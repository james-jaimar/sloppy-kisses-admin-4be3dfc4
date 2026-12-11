// Temporary one-off endpoint: imports verified Xero invoices. Delete after use.
import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { z } from "npm:zod@3";

const TOKEN_SHA256 = "ace4db4803faf148e26a3db4134cf69d8e82cefe5aab0ccc41e79e473c2339cf";
const TENANT = "75cc6a9e-9d17-4268-92ee-8b595c842dee";
const Body = z.object({ token: z.string().min(20), rows: z.array(z.record(z.unknown())).min(1).max(200) });

async function sha256(s: string) {
  const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return json({ error: parsed.error.flatten() }, 400);
  if (await sha256(parsed.data.token) !== TOKEN_SHA256) return json({ error: "Forbidden" }, 403);
  const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const { data, error } = await admin.rpc("import_xero_legacy_invoices", { p_tenant: TENANT, p_rows: parsed.data.rows });
  if (error) return json({ error: error.message }, 500);
  return json(data);
});
