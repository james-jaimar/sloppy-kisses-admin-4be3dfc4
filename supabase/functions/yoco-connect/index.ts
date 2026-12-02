// Staff-only: saves a tenant's Yoco secret key and registers the payment webhook with Yoco.
// Credentials live in payment_providers.settings (per tenant), never in env vars.
import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { z } from "npm:zod@3";
import { YOCO_API, yocoModeFromKey } from "../_shared/yoco.ts";

const url = Deno.env.get("SUPABASE_URL")!;
const admin = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const Body = z.object({ tenant_id: z.string().uuid(), secret_key: z.string().trim().min(10).max(300) });
const json = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "method_not_allowed" }, 405);
  const auth = req.headers.get("Authorization") ?? "";
  const userClient = createClient(url, Deno.env.get("SUPABASE_ANON_KEY")!, { global: { headers: { Authorization: auth } } });
  const { data: u } = await userClient.auth.getUser();
  if (!u?.user) return json({ error: "Please sign in again." }, 401);

  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return json({ error: parsed.error.flatten().fieldErrors }, 400);
  const { tenant_id, secret_key } = parsed.data;
  const { data: allowed } = await userClient.rpc("user_has_permission", { target_tenant_id: tenant_id, permission_code: "settings.payment_providers.manage" });
  if (!allowed) return json({ error: "You don't have permission to manage payment providers." }, 403);

  const mode = yocoModeFromKey(secret_key);
  if (!mode) return json({ error: "That doesn't look like a Yoco secret key (it starts with sk_test_ or sk_live_)." }, 400);

  const { data: existing } = await admin.from("payment_providers").select("id, settings")
    .eq("tenant_id", tenant_id).eq("provider", "yoco").maybeSingle();
  const prev = (existing?.settings ?? {}) as Record<string, unknown>;
  const headers = { Authorization: `Bearer ${secret_key}`, "Content-Type": "application/json" };

  // Remove the webhook registered with the previous key so Yoco doesn't send duplicates.
  if (prev.webhook_id && prev.secret_key) {
    await fetch(`${YOCO_API}/webhooks/${prev.webhook_id}`, { method: "DELETE", headers: { Authorization: `Bearer ${prev.secret_key}` } }).catch(() => null);
  }
  const webhookUrl = `${url}/functions/v1/yoco-webhook`;
  const res = await fetch(`${YOCO_API}/webhooks`, { method: "POST", headers,
    body: JSON.stringify({ name: `sloppy-kisses-${tenant_id.slice(0, 8)}-${Date.now()}`, url: webhookUrl }) });
  const reg = await res.json().catch(() => ({}));
  if (!res.ok || !reg?.secret) {
    console.error("[yoco-connect] webhook registration failed", res.status, JSON.stringify(reg).slice(0, 300));
    return json({ error: res.status === 401 || res.status === 403 ? "Yoco rejected that secret key." : "Yoco couldn't register the payment notification. Please try again." }, 400);
  }

  const settings = { ...prev, secret_key, webhook_id: reg.id ?? null, webhook_secret: reg.secret, webhook_url: webhookUrl, connected_at: new Date().toISOString() };
  const row = { tenant_id, provider: "yoco", mode, settings };
  const { error } = existing
    ? await admin.from("payment_providers").update({ mode, settings }).eq("id", existing.id)
    : await admin.from("payment_providers").insert({ ...row, enabled: false });
  if (error) return json({ error: error.message }, 500);
  return json({ ok: true, mode });
});
