// Notification dispatcher — resolves message templates, renders the body,
// sends via the tenant's SMTP settings (same transport as auth emails),
// and marks the notification_events row sent/failed. WhatsApp/SMS stubbed.
//
// Trigger with `supabase.functions.invoke("send-notifications")` or via cron.

import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";
import { MOBILE_PAYMENT_NOTICE } from "../_shared/mobile-payment-notice.ts";
import { hotelPaymentRequest } from "../_shared/hotel-payment-request.ts";
import { loadTransport, loadTenantBrand, renderBrandedHtml, sendMail, type MailAttachment } from "../_shared/comms-transport.ts";
import { htmlToText, looksLikeHtml } from "../_shared/html-email.ts";
import { groomingVisits, visitKey, visitSummary, visitWindow, type VisitBooking } from "../_shared/grooming-visits.ts";
import { VISIT_SELECT } from "../_shared/grooming-visits-read.ts";
import { hotelNotificationTemplate } from "../_shared/hotel-notifications.ts";
import { invoiceTemplateAliases } from "../_shared/invoice-template-context.ts";
import { catchupInvoiceIsUnpaid, invoicePdfAttachment, needsInvoiceAttachment } from "./invoice-attachment.ts";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";


const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

function render(tpl: string, ctx: Record<string, any>): string {
  return tpl.replace(/\{\{\s*([\w.]+)\s*\}\}/g, (_, path) => {
    const parts = String(path).split(".");
    let cur: any = ctx;
    for (const p of parts) { if (cur == null) return ""; cur = cur[p]; }
    return cur == null ? "" : String(cur);
  });
}

function isQuietHours(nowUtc: Date, quietStart: string, quietEnd: string): boolean {
  const parts = new Intl.DateTimeFormat("en-GB", { timeZone: "Africa/Johannesburg", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(nowUtc);
  const h = Number(parts.find((p) => p.type === "hour")?.value ?? 0) + Number(parts.find((p) => p.type === "minute")?.value ?? 0) / 60;
  const [sh, sm] = quietStart.split(":").map(Number);
  const [eh, em] = quietEnd.split(":").map(Number);
  const s = sh + (sm ?? 0) / 60;
  const e = eh + (em ?? 0) / 60;
  return s <= e ? h >= s && h < e : h >= s || h < e;
}
/** Reschedule payloads carry raw ISO times — expose them in SA-friendly wording. */
function fmtSaDateTime(iso: string | null | undefined): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "";
  const date = d.toLocaleDateString("en-ZA", {
    weekday: "short", day: "2-digit", month: "short", year: "numeric", timeZone: "Africa/Johannesburg",
  });
  const time = d.toLocaleTimeString("en-ZA", {
    hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "Africa/Johannesburg",
  });
  return `${date}, ${time}`;
}

function buildChangeCtx(payload: any): Record<string, string> {
  return {
    previous_start: fmtSaDateTime(payload?.from_start),
    new_start: fmtSaDateTime(payload?.to_start),
    previous_end: fmtSaDateTime(payload?.from_end),
    new_end: fmtSaDateTime(payload?.to_end),
    invoice_line: typeof payload?.invoice_line === "string" ? payload.invoice_line : "",
  };
}


function buildInvoiceCtx(invoice: any, brand: any): any {
  if (!invoice) return null;
  const appUrl = (brand?.app_url as string | undefined)?.replace(/\/+$/, "");
  const base = appUrl || Deno.env.get("APP_BASE_URL")?.replace(/\/+$/, "") || "";
  const public_url = invoice.public_view_token
    ? `${base}/i/${invoice.public_view_token}`
    : "";
  return {
    ...invoiceTemplateAliases(invoice),
    total: invoice.total != null ? Number(invoice.total).toFixed(2) : "",
    balance_due: invoice.balance_due != null ? Number(invoice.balance_due).toFixed(2) : "",
    public_url,
  };
}

async function logEmail(
  sb: ReturnType<typeof createClient>,
  tenantId: string,
  to: string,
  subject: string,
  status: "sent" | "failed" | "blocked",
  error: string | null,
  templateCode: string,
  snapshot?: Record<string, unknown>,
) {
  try {
    await sb.from("email_log").insert({
      tenant_id: tenantId,
      to_email: to,
      subject,
      status,
      error_message: error,
      template_code: templateCode,
      sent_at: status === "sent" ? new Date().toISOString() : null,
      ...snapshot,
    });
  } catch (e) {
    console.error("email_log insert failed:", (e as Error).message);
  }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  const sb = createClient(SUPABASE_URL, SERVICE_KEY);

  // Callers may target one booking (e.g. right after a reschedule) for instant delivery.
  let onlyBookingId: string | null = null;
  let onlyEventId: string | null = null;
  let callerTenantId: string | null = null;
  let groupIds: string[] = [];
  if (req.method === "POST") {
    try {
      const body = await req.json();
      const id = body?.booking_id;
      if (typeof body?.event_id === "string" && body.event_id.length > 0) onlyEventId = body.event_id;
      if (typeof id === "string" && id.length > 0) onlyBookingId = id;
      if (Array.isArray(body?.group_booking_ids)) {
        groupIds = body.group_booking_ids.filter((x: unknown) => typeof x === "string");
      }
    } catch { /* no body — drain everything */ }
  }

  // Browser callers may never drain other tenants' messages with the service client.
  const authorization = req.headers.get("Authorization") ?? "";
  const serviceCall = authorization === `Bearer ${SERVICE_KEY}` || req.headers.get("apikey") === SERVICE_KEY;
  if (onlyEventId && !serviceCall) {
    const caller = createClient(SUPABASE_URL, Deno.env.get("SUPABASE_ANON_KEY") ?? "", { global: { headers: { Authorization: authorization } } });
    const { data: auth } = await caller.auth.getUser();
    const reply = (status: number, error: string) => new Response(JSON.stringify({ error }), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    if (!auth.user) return reply(401, "Not authenticated");
    if (!onlyEventId && !onlyBookingId) return reply(400, "Choose a message or booking to send");
    const target = onlyEventId
      ? await caller.from("notification_events").select("tenant_id").eq("id", onlyEventId).maybeSingle()
      : await caller.from("bookings").select("tenant_id").eq("id", onlyBookingId).maybeSingle();
    if (!target.data) return reply(404, "Message or booking not found or access denied");
    callerTenantId = target.data.tenant_id;
    const permissions = onlyEventId ? ["comms.send"] : ["comms.send", "bookings.create", "bookings.update"];
    const checks = await Promise.all(permissions.map(permission_code => caller.rpc("user_has_permission", { target_tenant_id: callerTenantId, permission_code })));
    if (!checks.some(check => !check.error && check.data === true)) return reply(403, "You do not have permission to send this message");
    const { data: queued, error: queueError } = await sb.from("notification_events")
      .update({ status: "pending", error: null, attempts: 0, scheduled_for: null })
      .eq("tenant_id", callerTenantId).eq("id", onlyEventId).neq("status", "pending").select("id").maybeSingle();
    if (queueError) return reply(500, queueError.message);
    if (!queued) return reply(409, "This message is already queued or has changed. Refresh and check its status.");
  }

  // Batch booking: fold every "booking created" email into the first one.
  let groupSchedule = "";
  let groupPets = "";
  if (onlyBookingId && groupIds.length > 1) {
    const others = groupIds.filter((x) => x !== onlyBookingId);
    await sb.from("notification_events")
      .update({ status: "skipped", error: "Included in combined booking confirmation" })
      .in("booking_id", others).eq("event_type", "booking_created").eq("status", "pending");
    const { data: rows } = await sb
      .from("bookings")
      .select(VISIT_SELECT)
      .in("id", groupIds)
      .order("start_at");
    const petSet = new Set<string>();
    groupSchedule = groomingVisits((rows ?? []) as VisitBooking[]).map((visit) => {
      for (const b of visit) for (const bp of b.booking_pets ?? []) if (bp.pet) petSet.add(bp.pet.name);
      return visit[0]?.service_type.startsWith("grooming")
        ? `• ${visitSummary(visit, { includeEstimatedFinish: false })}`
        : `• ${fmtSaDateTime(visit[0]?.start_at)} — ${(visit[0]?.booking_pets ?? []).map(bp => bp.pet?.name).filter(Boolean).join(" & ")} (${visit[0]?.booking_number})`;
    }).join("\n");
    groupPets = Array.from(petSet).join(" & ");
  }

  let q = sb.from("notification_events").select("*").eq("status", "pending").or(`scheduled_for.is.null,scheduled_for.lte.${new Date().toISOString()}`).limit(20);
  if (onlyBookingId) q = q.eq("booking_id", onlyBookingId);
  if (onlyEventId) q = q.eq("id", onlyEventId);
  if (callerTenantId) q = q.eq("tenant_id", callerTenantId);
  const { data: events, error } = await q;

  if (error) {
    return new Response(JSON.stringify({ error: error.message }), { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  }

  let processed = 0, sent = 0, failed = 0, skipped = 0;
  for (const ev of events ?? []) {
    processed++;
    // Scheduled grooming delivery is claimed once, before any SMTP work.
    // A failed/interrupted delivery remains visible for staff review, not auto-resend.
    if (ev.payload?.grooming_scheduled_release === true || ev.payload?.pos_paid_receipt === true) {
      const { data: claimed, error: claimError } = await sb.from("notification_events")
        .update({ status: "failed", error: "Invoice delivery claimed; awaiting result" })
        .eq("id", ev.id).eq("status", "pending").select("id").maybeSingle();
      if (claimError || !claimed) { skipped++; continue; }
    }
    // A repeat/multi-dog series is still being saved: the booking form sends one
    // combined confirmation when done. Give it 3 minutes before the cron falls back.
    if (!onlyEventId && !onlyBookingId && ev.event_type === "booking_created" && ev.booking_id &&
        Date.now() - new Date(ev.created_at).getTime() < 3 * 60_000) {
      const { data: b } = await sb.from("bookings").select("recurring_rule_id, booking_group_id").eq("id", ev.booking_id).maybeSingle();
      if (b && ((b as any).recurring_rule_id || (b as any).booking_group_id)) { skipped++; continue; }
    }
    try {
      const [settingsRes, tenantRes, custRes, bookingRes, invoiceRes, petRes, tplRes] = await Promise.all([
        sb.from("comms_settings").select("*").eq("tenant_id", ev.tenant_id).maybeSingle(),
        sb.from("tenants").select("name").eq("id", ev.tenant_id).maybeSingle(),
        ev.customer_id ? sb.from("customers").select("*").eq("id", ev.customer_id).maybeSingle() : Promise.resolve({ data: null } as any),
        ev.booking_id ? sb.from("bookings").select("*").eq("id", ev.booking_id).maybeSingle() : Promise.resolve({ data: null } as any),
        ev.invoice_id ? sb.from("invoices").select("*").eq("id", ev.invoice_id).maybeSingle() : Promise.resolve({ data: null } as any),
        ev.pet_id ? sb.from("pets").select("*").eq("id", ev.pet_id).maybeSingle() : Promise.resolve({ data: null } as any),
        sb.from("message_templates").select("*").eq("tenant_id", ev.tenant_id).eq("event_code", ev.event_type).eq("channel", ev.channel).eq("is_active", true).maybeSingle(),
      ]);
      const settings = settingsRes.data;
      if (ev.payload?.invoice_attachment_catchup === "2026-12-10_11") {
        if (invoiceRes.error) throw invoiceRes.error;
        const { data: delivered, error: deliveryError } = await sb.from("email_log")
          .select("id").eq("tenant_id", ev.tenant_id).eq("invoice_id", ev.invoice_id)
          .eq("status", "sent").gte("created_at", "2026-12-09T22:00:00Z")
          .not("attachments", "eq", "[]").limit(1);
        if (deliveryError) throw deliveryError;
        if (!catchupInvoiceIsUnpaid(invoiceRes.data) || delivered?.length) {
          await sb.from("notification_events").update({ status: "skipped", error: "Catch-up no longer needed: invoice settled, unavailable or PDF already sent" }).eq("id", ev.id);
          skipped++;
          continue;
        }
      }
      if (ev.payload?.pos_paid_receipt === true && (!invoiceRes.data || invoiceRes.data.status !== "paid" || Number(invoiceRes.data.balance_due) > 0)) {
        await sb.from("notification_events").update({ status: "skipped", error: "Invoice is no longer paid" }).eq("id", ev.id);
        skipped++;
        continue;
      }
      if (ev.payload?.grooming_scheduled_release === true && (!invoiceRes.data || ["draft", "cancelled"].includes(invoiceRes.data.status))) {
        await sb.from("notification_events").update({ status: "skipped", error: "Invoice is not available for release" }).eq("id", ev.id);
        skipped++;
        continue;
      }
      const staffQuoteAlert = ev.payload?.hotel_quote_accept_staff === true;
      let tpl = staffQuoteAlert ? null : tplRes.data ?? (ev.event_type === "manual_message" && ev.booking_id && ev.payload?.message ? { subject: "{{payload.subject}}", body: "{{payload.message}}", body_format: "text" } : null);
      const serviceType = bookingRes.data?.service_type;
      const isHotel = serviceType === "hotel_dog" || serviceType === "hotel_cat";
      let staffConfirmed = false;
      if (isHotel && ev.event_type === "booking_status_changed" && ev.payload?.to === "confirmed") {
        const { data: review, error: reviewError } = await sb.from("hotel_booking_reviews")
          .select("confirmed_at").eq("booking_id", ev.booking_id).eq("tenant_id", ev.tenant_id).maybeSingle();
        if (reviewError) throw reviewError;
        staffConfirmed = Boolean(review?.confirmed_at);
      }
      // Staff-captured hotel enquiries: no "received" email until the customer accepts the quote.
      if (isHotel && ev.event_type === "booking_created" && ev.payload?.quote_accepted !== true &&
          bookingRes.data?.source === "staff_capture") {
        await sb.from("notification_events").update({ status: "skipped", error: "Staff enquiry: waits for quote acceptance" }).eq("id", ev.id);
        skipped++;
        continue;
      }
      const templateCode = staffQuoteAlert ? "hotel_quote_accepted_staff" : isHotel && ev.event_type === "booking_created" && ev.payload?.quote_accepted === true
        ? "hotel_quote_accepted"
        : hotelNotificationTemplate(ev.event_type, serviceType, ev.payload?.to, staffConfirmed);
      if (!templateCode) {
        await sb.from("notification_events").update({ status: "skipped", error: "Hotel stay not confirmed by staff" }).eq("id", ev.id);
        skipped++;
        continue;
      }
      if (templateCode !== ev.event_type) {
        const { data: hotelTemplate, error: templateError } = await sb.from("message_templates").select("*")
          .eq("tenant_id", ev.tenant_id).eq("event_code", templateCode).eq("channel", ev.channel).eq("is_active", true).maybeSingle();
        if (templateError) throw templateError;
        tpl = hotelTemplate;
      }
      if (staffQuoteAlert) {
        const { data: staffTemplate, error: staffTemplateError } = await sb.from("message_templates").select("*")
          .eq("tenant_id", ev.tenant_id).eq("event_code", "hotel_quote_accepted_staff").eq("channel", "email").eq("is_active", true).maybeSingle();
        if (staffTemplateError) throw staffTemplateError;
        tpl = staffTemplate;
      }
      const customer = staffQuoteAlert ? null : custRes.data;
      const brand = await loadTenantBrand(sb, ev.tenant_id);

      if (settings && isQuietHours(new Date(), settings.quiet_start ?? "20:00", settings.quiet_end ?? "07:00")) {
        skipped++;
        await sb.from("notification_events").update({ status: "pending", error: null, scheduled_for: new Date(Date.now() + 30 * 60_000).toISOString() }).eq("id", ev.id);
        continue;
      }

      if (!tpl) {
        await sb.from("notification_events").update({ status: "skipped", error: "No active template" }).eq("id", ev.id);
        skipped++;
        continue;
      }

      // Recipient
      let recipient: string | null = ev.recipient_email;
      if (!recipient) {
        if (ev.channel === "email") recipient = customer?.email ?? null;
        else recipient = customer?.mobile ?? null;
      }
      if (!recipient) {
        await sb.from("notification_events").update({ status: "skipped", error: "No recipient" }).eq("id", ev.id);
        skipped++;
        continue;
      }
      if (ev.channel === "email" && customer && customer.notify_email === false) {
        await sb.from("notification_events").update({ status: "skipped", error: "Opted out (email)" }).eq("id", ev.id);
        skipped++;
        continue;
      }

      // Pet name for booking events that carry no pet_id (booking_pets is the link).
      let pet: any = petRes.data;
      if (!pet && ev.booking_id) {
        const { data: bp } = await sb
          .from("booking_pets")
          .select("pet:pets(id, name)")
          .eq("booking_id", ev.booking_id)
          .limit(1);
        pet = (bp?.[0] as any)?.pet ?? null;
      }

      let visitRows: VisitBooking[] = [];
      const booking = bookingRes.data;
      if (booking?.service_type?.startsWith("grooming") && !["cancelled", "no_show"].includes(booking.status)) {
        let visitQuery = sb.from("bookings").select(VISIT_SELECT)
          .eq("tenant_id", ev.tenant_id).eq("customer_id", booking.customer_id);
        visitQuery = booking.booking_group_id ? visitQuery.eq("booking_group_id", booking.booking_group_id) : visitQuery.eq("id", booking.id);
        const { data: siblings, error: siblingError } = await visitQuery.order("start_at");
        if (siblingError) throw siblingError;
        visitRows = ((siblings ?? []) as VisitBooking[]).filter(b => visitKey(b) === visitKey(booking));
        // Cron fallback also folds one day's dogs into one initial confirmation.
        if (!groupSchedule && ev.event_type === "booking_created" && visitRows.length > 1) {
          await sb.from("notification_events").update({ status: "skipped", error: "Included in combined booking confirmation" })
            .eq("tenant_id", ev.tenant_id).eq("event_type", "booking_created").eq("status", "pending")
            .in("booking_id", visitRows.filter(b => b.id !== ev.booking_id).map(b => b.id));
          // A sibling may already be in this drain's snapshot.
          const { data: current } = await sb.from("notification_events").select("status").eq("id", ev.id).maybeSingle();
          if (current?.status !== "pending") { skipped++; continue; }
        }
      }
      const window = visitWindow(visitRows);
      const appointmentSummary = visitSummary(visitRows, { includeEstimatedFinish: false });
      const isGroup = Boolean(groupSchedule) && ev.event_type === "booking_created";
      const invoiceContext = buildInvoiceCtx(invoiceRes.data, brand);
      if (invoiceContext) {
        const { data: yocoEnabled, error: yocoError } = await sb.rpc("invoice_yoco_enabled", { p_invoice_id: invoiceRes.data.id });
        if (yocoError) throw yocoError;
        invoiceContext.payment_url = yocoEnabled === true && Number(invoiceRes.data.balance_due) > 0 ? invoiceContext.public_url : "";
      }
      if (isGroup && groupPets) pet = { ...(pet ?? {}), name: groupPets };
      else if (window?.pets.length) pet = { ...(pet ?? {}), name: window.pets.join(" & ") };
      const ctx = {
        tenant: tenantRes.data,
        customer,
        booking: bookingRes.data ? {
          ...bookingRes.data,
          ...(window ? { start_at: fmtSaDateTime(window.start), end_at: fmtSaDateTime(window.end) } : {}),
          staff_url: `${(brand?.app_url || Deno.env.get("APP_BASE_URL") || "").replace(/\/+$/, "")}/admin/bookings/${ev.booking_id}`,
          portal_url: `${(brand?.app_url || Deno.env.get("APP_BASE_URL") || "").replace(/\/+$/, "")}/customer/bookings/${ev.booking_id}`,
        } : null,
        invoice: invoiceContext,
        pet,
        vaccine: ev.payload?.vaccine ?? {},
        change: buildChangeCtx(ev.payload),
        payload: ev.payload,
        schedule: isGroup ? groupSchedule : appointmentSummary,
        appointment: { summary: appointmentSummary, arrival: window ? fmtSaDateTime(window.start) : "", estimated_finish: window ? fmtSaDateTime(window.end) : "" },
      };

      const tenantName = (tenantRes.data as any)?.name ?? "Sloppy Kisses";
      const fallbackSubject = `${ev.event_type} — ${tenantName}`;
      let subject = (tpl.subject ? render(tpl.subject, ctx) : "") || fallbackSubject;
      if (isGroup) {
        const n = groupSchedule.split("\n").length;
        subject = `Your ${n === 1 ? "grooming visit is" : `${n} visits are`} booked — ${tenantName}`;
      }
      let rendered = render(tpl.body, ctx);
      const isHtml = (tpl as any).body_format === "html" || looksLikeHtml(rendered);
      if (ev.channel === "email" && ["invoice_issued", "invoice_reminder"].includes(ev.event_type) && invoiceContext?.payment_url && !rendered.includes(invoiceContext.payment_url)) {
        const safeUrl = String(invoiceContext.payment_url).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
        rendered += isHtml ? `<p><a href="${safeUrl}">View invoice &amp; pay with Yoco</a></p>` : `\n\nView invoice & pay with Yoco: ${invoiceContext.payment_url}`;
      }
      if (isGroup && !/\{\{\s*schedule\s*\}\}/.test(tpl.body)) {
        const heading = "Your visit details:";
        rendered += isHtml
          ? `<p><strong>${heading}</strong></p><ul>${groupSchedule.split("\n").map((l) => `<li>${l.replace(/^•\s*/, "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")}</li>`).join("")}</ul><p>Each visit has its own invoice; invoicing emails follow your booking’s billing schedule.</p>`
          : `\n\n${heading}\n${groupSchedule}\n\nEach visit has its own invoice; invoicing emails follow your booking’s billing schedule.`;
      }
      if (!isGroup && appointmentSummary && !/\{\{\s*(schedule|appointment\.summary)\s*\}\}/.test(tpl.body)) {
        rendered += isHtml ? `<p>${appointmentSummary.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")}</p>` : `\n\n${appointmentSummary}`;
      }
      if (booking?.service_type === "grooming_mobile" && ["booking_created", "booking_rescheduled", "booking_reminder_24h", "invoice_issued"].includes(ev.event_type)) {
        rendered += isHtml ? `<p><strong>${MOBILE_PAYMENT_NOTICE}</strong></p>` : `\n\n${MOBILE_PAYMENT_NOTICE}`;
      }
      if (isHotel && booking?.start_date && invoiceRes.data && ["invoice_issued", "invoice_reminder"].includes(ev.event_type)) {
        const { data: policy, error: policyError } = await sb.from("hotel_workflow_settings")
          .select("payment_cutoff_days, advance_deposit_pct").eq("tenant_id", ev.tenant_id).maybeSingle();
        if (policyError) throw policyError;
        const today = new Date().toLocaleDateString("en-CA", { timeZone: "Africa/Johannesburg" });
        const days = Math.round((Date.parse(booking.start_date + "T00:00:00Z") - Date.parse(today + "T00:00:00Z")) / 86400000);
        const cutoff = Number(policy?.payment_cutoff_days ?? 14);
        const pct = Number(policy?.advance_deposit_pct ?? 50);
        const request = hotelPaymentRequest(Number(invoiceRes.data.total), Number(invoiceRes.data.amount_paid), Number(invoiceRes.data.balance_due), days, cutoff, pct);
        const notice = request.fullBalance
          ? `Your stay starts on ${booking.start_date}. Full outstanding balance of R${request.required.toFixed(2)} is now required before your stay.`
          : request.required > 0
          ? `A ${pct}% deposit is required now: R${request.required.toFixed(2)}. The remaining balance is due ${cutoff} days before your stay starts on ${booking.start_date}.`
          : `Your deposit has been received. The remaining balance of R${Number(invoiceRes.data.balance_due).toFixed(2)} is due ${cutoff} days before your stay starts on ${booking.start_date}.`;
        rendered += isHtml ? `<p><strong>${notice}</strong></p>` : `\n\n${notice}`;
      }
      // WhatsApp/SMS always get the plain-text form.
      const body = isHtml ? htmlToText(rendered) : rendered;
      const html = renderBrandedHtml(brand, tenantName, isHtml ? rendered : body, { isHtml });

      if (ev.channel === "email") {
        if (ev.payload?.grooming_scheduled_release !== true && ev.payload?.pos_paid_receipt !== true) {
          const { data: claimed, error: claimError } = await sb.from("notification_events")
            .update({ status: "failed", error: "Email delivery claimed; awaiting result" })
            .eq("id", ev.id).eq("status", "pending").select("id").maybeSingle();
          if (claimError) throw claimError;
          if (!claimed) { skipped++; continue; }
        }
        const transport = await loadTransport(sb, ev.tenant_id);
        if (!transport) {
          failed++;
          const errMsg = "SMTP not configured — Settings → Email Server";
          await sb.from("notification_events").update({
            status: "failed", error: errMsg, subject, body_rendered: body,
            recipient_email: recipient, attempts: (ev.attempts ?? 0) + 1,
          }).eq("id", ev.id);
          await logEmail(sb, ev.tenant_id, recipient, subject ?? "(no subject)", "failed", errMsg, `notify.${ev.event_type}`);
          continue;
        }
        let attachments: MailAttachment[] | undefined;
        if (needsInvoiceAttachment(ev.event_type, ev.payload?.pos_paid_receipt === true)) {
          if (invoiceRes.error) throw invoiceRes.error;
          if (!invoiceRes.data) throw new Error("Invoice unavailable; email not sent without its PDF");
          attachments = [await invoicePdfAttachment(SUPABASE_URL, SERVICE_KEY, invoiceRes.data)];
        }
        const snapshot = {
          body_html: html, body_text: body, from_email: transport.from_name ? `${transport.from_name} <${transport.from_email}>` : transport.from_email,
          attachments: (attachments ?? []).map(a => ({ filename: a.filename, content_type: a.contentType })),
          notification_event_id: ev.id, customer_id: ev.customer_id, booking_id: ev.booking_id, invoice_id: ev.invoice_id,
        };
        const result = await sendMail(transport, recipient, subject, body, html, {
          admin: sb,
          tenantId: ev.tenant_id,
          templateCode: `notify.${ev.event_type}`,
          customerId: ev.customer_id ?? null,
          bookingId: ev.booking_id ?? null,
          invoiceId: ev.invoice_id ?? null,
        }, attachments);
        if (result.ok) {
          sent++;
          await sb.from("notification_events").update({
            status: "sent", sent_at: new Date().toISOString(), subject, body_rendered: body,
            recipient_email: recipient, template_key: `${tpl.event_code}:${tpl.channel}`,
            provider_message_id: null, attempts: (ev.attempts ?? 0) + 1,
          }).eq("id", ev.id);
          await logEmail(sb, ev.tenant_id, recipient, subject, "sent", null, `notify.${ev.event_type}`, snapshot);
          // Copy the same message to any second contacts who should receive emails.
          if (ev.customer_id && !staffQuoteAlert) {
            const { data: extras } = await sb
              .from("customer_contacts")
              .select("email")
              .eq("customer_id", ev.customer_id)
              .eq("receives_emails", true)
              .not("email", "is", null);
            for (const c of extras ?? []) {
              const cc = (c as any).email as string;
              if (!cc || cc.toLowerCase() === recipient.toLowerCase()) continue;
              const copy = await sendMail(transport, cc, subject, body, html, {
                admin: sb,
                tenantId: ev.tenant_id,
                templateCode: `notify.${ev.event_type}`,
                customerId: ev.customer_id ?? null,
                bookingId: ev.booking_id ?? null,
                invoiceId: ev.invoice_id ?? null,
              }, attachments);
              await logEmail(
                sb, ev.tenant_id, cc, subject,
                copy.ok ? "sent" : (copy as { blocked?: boolean }).blocked ? "blocked" : "failed",
                copy.ok ? null : (copy as any).error ?? null,
                `notify.${ev.event_type}`,
                snapshot,
              );
            }
          }
        } else if ((result as { blocked?: boolean }).blocked) {
          // Global send lock is on and this recipient is not allowlisted.
          // Record it as blocked (not failed) so it is never silently retried.
          skipped++;
          await sb.from("notification_events").update({
            status: "blocked", error: result.error, subject, body_rendered: body,
            recipient_email: recipient, attempts: (ev.attempts ?? 0) + 1,
          }).eq("id", ev.id);
        } else {
          failed++;
          await sb.from("notification_events").update({
            status: "failed", error: result.error, subject, body_rendered: body,
            recipient_email: recipient, attempts: (ev.attempts ?? 0) + 1,
          }).eq("id", ev.id);
          await logEmail(sb, ev.tenant_id, recipient, subject, "failed", result.error, `notify.${ev.event_type}`, snapshot);
        }
      } else {
        // whatsapp/sms — provider not wired yet
        await sb.from("notification_events").update({
          status: "skipped", error: `${ev.channel} provider not configured`,
          subject, body_rendered: body, recipient_phone: recipient,
          template_key: `${tpl.event_code}:${tpl.channel}`,
        }).eq("id", ev.id);
        skipped++;
      }
    } catch (e) {
      failed++;
      await sb.from("notification_events").update({ status: "failed", error: (e as Error).message, attempts: (ev.attempts ?? 0) + 1 }).eq("id", ev.id);
    }
  }

  return new Response(JSON.stringify({ processed, sent, failed, skipped }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
});