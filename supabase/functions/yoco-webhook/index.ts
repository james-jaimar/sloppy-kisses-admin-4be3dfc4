// Public Yoco webhook receiver. Trust = Standard Webhooks signature with the tenant's stored secret.
// Records the payment locally only (payments never push to Xero). Dedupes on the Yoco payment id.
import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { verifyYocoWebhook } from "../_shared/yoco.ts";

const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const json = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });
const UUID = /^[0-9a-f-]{36}$/i;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "method_not_allowed" }, 405);
  const raw = await req.text();
  let evt: any;
  try { evt = JSON.parse(raw); } catch { return json({ error: "bad_json" }, 400); }
  const p = evt?.payload ?? {};
  const meta = p?.metadata ?? {};
  const invoiceId = String(meta.invoiceId ?? "");
  if (!UUID.test(invoiceId)) return json({ ok: true, ignored: "no_invoice" }, 202);

  const { data: inv } = await admin.from("invoices").select("id, tenant_id, customer_id, invoice_number").eq("id", invoiceId).maybeSingle();
  if (!inv) return json({ error: "invoice_not_found" }, 404);
  const { data: prov } = await admin.from("payment_providers").select("mode, settings").eq("tenant_id", inv.tenant_id).eq("provider", "yoco").maybeSingle();
  const secret = String((prov?.settings as any)?.webhook_secret ?? "");
  const ok = await verifyYocoWebhook({ secret, id: req.headers.get("webhook-id"), timestamp: req.headers.get("webhook-timestamp"),
    signature: req.headers.get("webhook-signature"), body: raw });

  const { data: log } = await admin.from("payment_webhook_events").insert({
    provider: "yoco", tenant_id: inv.tenant_id, invoice_id: inv.id, provider_mode: prov?.mode ?? null,
    m_payment_id: inv.id, pf_payment_id: p?.id ? `yoco:${p.id}` : null, payment_status: evt?.type ?? null,
    amount_gross: typeof p?.amount === "number" ? p.amount / 100 : null, outcome: ok ? "received" : "bad_signature",
    raw_body: raw, payload: evt, source_ip: req.headers.get("x-forwarded-for"),
  }).select("id").maybeSingle();
  const finish = async (outcome: string, patch: Record<string, unknown>, body: unknown, status = 200) => {
    if (log?.id) await admin.from("payment_webhook_events").update({ outcome, ...patch }).eq("id", log.id);
    return json(body, status);
  };
  if (!ok) return json({ error: "bad_signature" }, 403);
  if (evt?.type !== "payment.succeeded" || p?.status !== "succeeded" || !p?.id) return finish("ignored", { error_text: `type ${evt?.type}` }, { ok: true });
  if (p.currency && p.currency !== "ZAR") return finish("error", { error_text: `currency ${p.currency}` }, { error: "currency" }, 400);

  const ref = `yoco:${p.id}`;
  const { data: dup } = await admin.from("payments").select("id").eq("pf_payment_id", ref).maybeSingle();
  if (dup) return finish("dedup", { payment_id: dup.id }, { ok: true, dedup: true });

  const { data: ins, error } = await admin.from("payments").insert({
    tenant_id: inv.tenant_id, customer_id: inv.customer_id, invoice_id: inv.id, amount: Number(p.amount) / 100,
    payment_method: "yoko", payment_reference: String(meta.checkoutId ?? p.id), provider: "yoco",
    provider_mode: p.mode ?? prov?.mode ?? null, pf_payment_id: ref, provider_payload: evt, status: "captured",
    paid_at: evt?.createdDate ?? new Date().toISOString(), notes: "Yoco online payment",
  }).select("id").maybeSingle();
  if (error) {
    if (error.code === "23505") return finish("dedup", {}, { ok: true, dedup: true });
    return finish("error", { error_text: error.message }, { error: "record_failed" }, 500);
  }
  if (UUID.test(String(meta.attemptId ?? ""))) {
    await admin.from("payment_attempts").update({ status: "completed", payment_id: ins?.id ?? null }).eq("id", meta.attemptId);
  }
  return finish("accepted", { payment_id: ins?.id ?? null }, { ok: true });
});
