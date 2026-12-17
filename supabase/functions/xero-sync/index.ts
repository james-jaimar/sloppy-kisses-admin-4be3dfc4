// One entry point for all Xero pushes: connection test, contacts, invoices,
// payments, credit notes, plus the queue worker used by auto-push.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";
import { pace, xero, xeroConnections, xeroDate } from "../_shared/xero.ts";
import { assertFeature } from "../_shared/features.ts";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { PAYMENT_SYNC_DISABLED, withPaymentSync } from "./paymentSyncPolicy.ts";
import { isImportedXeroHotelInvoice } from "../_shared/legacyHotelImport.ts";
import { creditAmountType } from "./creditAmountType.ts";
import { creditEntryAction, creditNoteInvoiceAllocation, invoiceCreditAdjustment, invoicePaymentAmount } from "./creditSync.ts";
import { quotePushSteps } from "./quotePushSteps.ts";
import { xeroInvoiceReference } from "./xeroInvoiceReference.ts";
import { xeroInvoiceLineAmounts } from "./xeroInvoiceLineAmounts.ts";

const cors = {
  ...corsHeaders,
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY")!;

const j = (s: number, b: unknown) =>
  new Response(JSON.stringify(b), { status: s, headers: { ...cors, "Content-Type": "application/json" } });

const admin = createClient(SUPABASE_URL, SERVICE_KEY);

type Settings = {
  tenant_id: string;
  enabled: boolean;
  auto_push: boolean;
  sync_payments: boolean;
  xero_tenant_id: string | null;
  default_sales_account: string;
  service_account_codes: Record<string, string>;
  default_tax_type: string;
  zero_rated_tax_type: string;
  line_amount_type: string;
  payment_accounts: Record<string, string>;
  credit_account?: string | null;
  credit_sync_from?: string | null;
};

async function logSync(row: Record<string, unknown>) {
  await admin.from("xero_sync_log").insert(row);
}

const GUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const isGuid = (v: unknown) => typeof v === "string" && GUID.test(v.trim());
const esc = (v: string) => v.replace(/\\/g, "\\\\").replace(/"/g, '\\"');

/** True when the Xero contact exists and is ACTIVE (not archived/merged/deleted). */
async function contactIsLive(ctx: { tenantId: string }, id: string): Promise<boolean> {
  try {
    const r = await xero(ctx, `Contacts/${id}`, { retries: 1 });
    const c = r?.Contacts?.[0];
    return !!c?.ContactID && (c.ContactStatus ?? "ACTIVE") === "ACTIVE";
  } catch (e) {
    const m = String((e as Error)?.message ?? e);
    if (/\[(404|400)\]|not found/i.test(m)) return false;
    throw e;
  }
}

/** Look for an existing Xero contact before creating a new one. */
async function findContact(ctx: { tenantId: string }, c: any): Promise<string | null> {
  const tries: string[] = [];
  if (c.customer_number) tries.push(`AccountNumber=="${esc(String(c.customer_number))}"`);
  if (c.email) tries.push(`EmailAddress=="${esc(String(c.email))}"`);
  const name = c.full_name || [c.first_name, c.last_name].filter(Boolean).join(" ");
  if (name) tries.push(`Name=="${esc(name)}"`);

  for (const where of tries) {
    const found = await xero(ctx, `Contacts?where=${encodeURIComponent(where)}`);
    const live = (found?.Contacts ?? []).find((x: any) => (x.ContactStatus ?? "ACTIVE") === "ACTIVE");
    if (live?.ContactID) return live.ContactID as string;
  }
  return null;
}

async function getSettings(tenantId: string): Promise<Settings> {
  await assertFeature(admin, tenantId, "integrations.xero", "The Xero integration");
  const { data, error } = await admin.from("xero_settings").select("*").eq("tenant_id", tenantId).maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) throw new Error("Xero is not configured for this tenant yet.");
  if (!data.xero_tenant_id) throw new Error("Pick a Xero organisation in Settings → Xero first.");
  return data as unknown as Settings;
}

// ---------- Contacts ----------
async function pushCustomer(s: Settings, customerId: string, actor: string | null) {
  const ctx = { tenantId: s.xero_tenant_id! };
  const { data: c, error } = await admin
    .from("customers")
    .select("id, tenant_id, full_name, first_name, last_name, email, mobile, phone_alt, address_line_1, address_line_2, suburb, city, province, postcode, customer_number, xero_customer_id")
    .eq("id", customerId).single();
  if (error || !c) throw new Error(error?.message ?? "Customer not found");

  // Legacy imports stored names in this column — only trust a real Xero GUID.
  let contactId = isGuid(c.xero_customer_id) ? String(c.xero_customer_id).trim() : null;
  // A stored id can go stale (contact deleted, merged or archived in Xero).
  if (contactId && !(await contactIsLive(ctx, contactId))) {
    await logSync({ tenant_id: s.tenant_id, entity_type: "customer", entity_id: c.id, entity_label: c.full_name,
      action: "relink", status: "success", xero_id: contactId, triggered_by: actor,
      error_message: "Stored Xero contact not found or inactive; re-matching" });
    contactId = null;
  }
  if (!contactId) contactId = await findContact(ctx, c);

  const contact: Record<string, unknown> = {
    Name: c.full_name || [c.first_name, c.last_name].filter(Boolean).join(" ") || c.email || "Customer",
    FirstName: c.first_name ?? undefined,
    LastName: c.last_name ?? undefined,
    EmailAddress: c.email ?? undefined,
    AccountNumber: c.customer_number ?? undefined,
    Phones: [
      c.mobile ? { PhoneType: "MOBILE", PhoneNumber: c.mobile } : null,
      c.phone_alt ? { PhoneType: "DEFAULT", PhoneNumber: c.phone_alt } : null,
    ].filter(Boolean),
    Addresses: [{
      AddressType: "STREET",
      AddressLine1: c.address_line_1 ?? undefined,
      AddressLine2: c.address_line_2 ?? undefined,
      City: c.city ?? c.suburb ?? undefined,
      Region: c.province ?? undefined,
      PostalCode: c.postcode ?? undefined,
      Country: "South Africa",
    }],
  };
  if (contactId) contact.ContactID = contactId;

  const res = await xero(ctx, "Contacts", { method: "POST", body: { Contacts: [contact] } });
  const saved = res?.Contacts?.[0];
  if (!saved?.ContactID) throw new Error(`Xero did not return a contact: ${JSON.stringify(res).slice(0, 400)}`);

  await admin.from("customers").update({ xero_customer_id: saved.ContactID }).eq("id", c.id);
  await logSync({
    tenant_id: s.tenant_id, entity_type: "customer", entity_id: c.id, entity_label: contact.Name,
    action: contactId ? "update" : "create", status: "success", xero_id: saved.ContactID, triggered_by: actor,
  });
  return saved.ContactID as string;
}

// ---------- Invoices ----------
const PUSHABLE_INVOICE_STATUSES = ["issued", "sent", "part_paid", "paid", "overdue"];

// Xero rejects a line whose ItemCode does not exist, so cache what the org has.
const itemCodeCache = new Map<string, Set<string>>();
async function knownItemCodes(ctx: { tenantId: string }): Promise<Set<string>> {
  const hit = itemCodeCache.get(ctx.tenantId);
  if (hit) return hit;
  const set = new Set<string>();
  try {
    const res = await xero(ctx, "Items");
    for (const it of res?.Items ?? []) if (it?.Code) set.add(String(it.Code));
  } catch { /* item lookup is best-effort; lines just go without a code */ }
  itemCodeCache.set(ctx.tenantId, set);
  return set;
}

const normCode = (c: string) => c.trim().replace(/\.+$/, "").replace(/^0+(?=.)/, "").toUpperCase();
/** Exact Xero item code, else one that matches ignoring leading zeroes / trailing dots. */
function matchItemCode(valid: Set<string>, wanted: string): string | undefined {
  const w = wanted.trim();
  if (valid.has(w)) return w;
  const n = normCode(w);
  for (const c of valid) if (normCode(c) === n) return c;
  return undefined;
}

/** Create/update Xero Items from the tenant's billing item codes. */
async function pushItemCodes(s: Settings, actor: string | null) {
  const ctx = { tenantId: s.xero_tenant_id! };
  const { data: rows } = await admin
    .from("billing_item_codes").select("id, code, label, kind, ref_key")
    .eq("tenant_id", s.tenant_id).eq("active", true);
  const wanted = (rows ?? []).filter((r) => r.code);
  if (!wanted.length) return { pushed: 0 };

  const existing = await knownItemCodes(ctx);
  const { data: addonRates } = await admin.from("grooming_addons").select("code,price_zar").eq("tenant_id",s.tenant_id);
  const items = wanted.map((r) => ({
    Code: r.code,
    Name: (r.label ?? r.code).slice(0, 50),
    SalesDetails: { AccountCode: r.kind === "addon" ? (s.service_account_codes?.grooming_inhouse || s.default_sales_account) : (s.service_account_codes?.[r.ref_key] || s.default_sales_account), TaxType: s.default_tax_type,
      ...(r.kind === "addon" ? { UnitPrice: Number(addonRates?.find(a => a.code === r.ref_key)?.price_zar ?? 0) } : {}) },
    IsSold: true,
  }));
  await xero(ctx, "Items", { method: "POST", body: { Items: items } });
  for (const r of wanted) existing.add(String(r.code));
  await logSync({
    tenant_id: s.tenant_id, entity_type: "item", action: "push", status: "success",
    entity_label: `${items.length} item codes`, triggered_by: actor,
  });
  return { pushed: items.length };
}

async function pushInvoice(s: Settings, invoiceId: string, actor: string | null) {
  const ctx = { tenantId: s.xero_tenant_id! };
  const { data: inv, error } = await admin
    .from("invoices")
    .select("id, tenant_id, invoice_number, status, issue_date, due_date, notes, customer_id, xero_invoice_id, invoice_items(id, description, quantity, line_total, vat_amount, xero_account_code, item_code, vat_rate, sort_order, booking_id, source_type, product:products(external_code, xero_account_code))")
    .eq("id", invoiceId).single();
  if (error || !inv) throw new Error(error?.message ?? "Invoice not found");
  if (isImportedXeroHotelInvoice(inv)) {
    await logSync({ tenant_id: s.tenant_id, entity_type: "invoice", entity_id: inv.id, entity_label: inv.invoice_number,
      action: "skip", status: "skipped", xero_id: inv.xero_invoice_id,
      error_message: "Existing Xero invoice retained; local payment updates do not rewrite it.", triggered_by: actor });
    return { skipped: true, reason: "Existing Xero hotel invoice" };
  }
  if (!PUSHABLE_INVOICE_STATUSES.includes(String(inv.status))) {
    await logSync({ tenant_id: s.tenant_id, entity_type: "invoice", entity_id: inv.id, entity_label: inv.invoice_number,
      action: "skip", status: "skipped", error_message: `Status ${inv.status} is not pushed to Xero`, triggered_by: actor });
    return { skipped: true };
  }

  const lineTotalSum = (inv.invoice_items ?? []).reduce((t: number, l: any) => t + Number(l.line_total ?? 0), 0);
  if (inv.xero_invoice_id && lineTotalSum === 0) {
    await logSync({ tenant_id: s.tenant_id, entity_type: "invoice", entity_id: inv.id, entity_label: inv.invoice_number,
      action: "skip", status: "skipped", error_message: "Zero-value invoice already in Xero — not modifiable", triggered_by: actor });
    return { skipped: true };
  }

  const contactId = await ensureContact(s, inv.customer_id as string, actor);

  // Service-level account codes come from the booking behind each line, when there is one.
  const bookingIds = (inv.invoice_items ?? []).map((l: any) => l.booking_id).filter(Boolean);
  const serviceByBooking: Record<string, string> = {};
  if (bookingIds.length) {
    const { data: bks } = await admin.from("bookings").select("id, service_type").in("id", bookingIds);
    for (const b of bks ?? []) serviceByBooking[b.id] = b.service_type;
  }

  // SKUs: per-service item codes configured in Settings → Billing item codes.
  const { data: codeRows } = await admin
    .from("billing_item_codes").select("kind, ref_key, code")
    .eq("tenant_id", s.tenant_id).eq("active", true);
  const serviceItemCode: Record<string, string> = {};
  const addonItemCode: Record<string, string> = {};
  for (const r of codeRows ?? []) if (r.kind === "service" && r.code) serviceItemCode[r.ref_key] = r.code;
  for (const r of codeRows ?? []) if (r.kind === "addon" && r.code) addonItemCode[r.ref_key] = r.code;

  const validCodes = await knownItemCodes(ctx);
  // Service lines without a booking link (e.g. extra add-ons) inherit the invoice's single service.
  const distinctServices = [...new Set(Object.values(serviceByBooking))];
  const invoiceService = distinctServices.length === 1 ? distinctServices[0] : null;

  const lines = (inv.invoice_items ?? [])
    .sort((a: any, b: any) => (a.sort_order ?? 0) - (b.sort_order ?? 0))
    .map((l: any) => {
      const wanted = (l.item_code?.startsWith("GROOM_ADDON:") ? addonItemCode[l.item_code.slice(12)] : l.item_code)
        || l.product?.external_code
        || (l.booking_id ? serviceItemCode[serviceByBooking[l.booking_id]] : null)
        || undefined;
      const itemCode = wanted ? matchItemCode(validCodes, String(wanted)) : undefined;
      return {
        Description: l.description || "Service",
        ...xeroInvoiceLineAmounts(l, s.line_amount_type),
        ItemCode: itemCode,
        AccountCode: l.xero_account_code
          || l.product?.xero_account_code
          || (l.booking_id ? s.service_account_codes?.[serviceByBooking[l.booking_id]] : null)
          || (!l.booking_id && !l.product_id && !l.product && invoiceService ? s.service_account_codes?.[invoiceService] : null)
          || s.default_sales_account,
        TaxType: Number(l.vat_rate ?? 0) > 0 ? s.default_tax_type : s.zero_rated_tax_type,
      };
    });
  if (!lines.length) throw new Error("Invoice has no line items");

  // Manual Xero invoices may already use our next number: skip to a free one.
  if (!inv.xero_invoice_id) {
    for (let i = 0; i < 50; i++) {
      const hit = await xero(ctx, `Invoices?InvoiceNumbers=${encodeURIComponent(inv.invoice_number)}&summaryOnly=true`);
      if (!(hit?.Invoices ?? []).length) break;
      const { data: num, error: nErr } = await admin.rpc("next_invoice_number", { target_tenant_id: s.tenant_id });
      if (nErr || !num) throw new Error(nErr?.message ?? "Could not allocate a new invoice number");
      const taken = inv.invoice_number;
      const { error: uErr } = await admin.from("invoices").update({ invoice_number: num }).eq("id", inv.id);
      if (uErr) throw new Error(`Renumber failed: ${uErr.message}`);
      await logSync({ tenant_id: s.tenant_id, entity_type: "invoice", entity_id: inv.id, entity_label: String(num),
        action: "renumber", status: "success", error_message: `${taken} already exists in Xero; renumbered to ${num}`, triggered_by: actor });
      inv.invoice_number = num as string;
    }
  }
  const reference = xeroInvoiceReference(inv.invoice_number);

  const payload: Record<string, unknown> = {
    Type: "ACCREC",
    Contact: { ContactID: contactId },
    Date: xeroDate(inv.issue_date),
    DueDate: xeroDate(inv.due_date),
    InvoiceNumber: inv.invoice_number,
    Reference: reference,
    LineAmountTypes: s.line_amount_type,
    Status: "AUTHORISED",
    LineItems: lines,
  };
  if (inv.xero_invoice_id) payload.InvoiceID = inv.xero_invoice_id;

  const res = await xero(ctx, "Invoices", { method: "POST", body: { Invoices: [payload] } });
  const saved = res?.Invoices?.[0];
  if (!saved?.InvoiceID) throw new Error(`Xero did not return an invoice: ${JSON.stringify(res).slice(0, 400)}`);

  await admin.from("invoices")
    .update({ xero_invoice_id: saved.InvoiceID, xero_invoice_number: saved.InvoiceNumber ?? inv.invoice_number })
    .eq("id", inv.id);
  await logSync({
    tenant_id: s.tenant_id, entity_type: "invoice", entity_id: inv.id, entity_label: inv.invoice_number,
    action: inv.xero_invoice_id ? "update" : "create", status: "success", xero_id: saved.InvoiceID, triggered_by: actor,
  });
  return { xero_id: saved.InvoiceID };
}

async function ensureContact(s: Settings, customerId: string, actor: string | null) {
  const cached = contactCache.get(customerId);
  if (cached) return cached;
  const { data } = await admin.from("customers").select("xero_customer_id").eq("id", customerId).maybeSingle();
  // Legacy imports left non-GUID text here; only a real Xero id is usable.
  if (isGuid(data?.xero_customer_id)) {
    const id = String(data!.xero_customer_id).trim();
    if (await contactIsLive({ tenantId: s.xero_tenant_id! }, id)) {
      contactCache.set(customerId, id);
      return id;
    }
  }
  const id = await pushCustomer(s, customerId, actor);
  contactCache.set(customerId, id);
  return id;
}

/** Per-invocation contact cache — avoids re-searching Xero for the same customer. */
const contactCache = new Map<string, string>();

// ---------- Payments ----------
const XERO_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function pushPayment(s: Settings, paymentId: string, actor: string | null) {
  // Re-read before any provider call: disabling the setting also stops a
  // worker invocation that loaded its settings before the change.
  const { data: current, error: settingsError } = await admin.from("xero_settings")
    .select("sync_payments").eq("tenant_id", s.tenant_id).maybeSingle();
  if (settingsError) throw new Error(settingsError.message);
  if (current?.sync_payments !== true) return { skipped: true, reason: PAYMENT_SYNC_DISABLED };
  const ctx = { tenantId: s.xero_tenant_id! };
  const { data: p, error } = await admin
    .from("payments")
    .select("id, tenant_id, invoice_id, amount, paid_at, payment_method, payment_reference, xero_payment_id, status")
    .eq("id", paymentId).single();
  if (error || !p) throw new Error(error?.message ?? "Payment not found");
  if (p.xero_payment_id) return { skipped: true, reason: "already in Xero" };
  if (!p.invoice_id) {
    await logSync({ tenant_id: s.tenant_id, entity_type: "payment", entity_id: p.id, action: "skip", status: "skipped",
      error_message: "Payment is not linked to an invoice", triggered_by: actor });
    return { skipped: true };
  }

  const { data: inv } = await admin.from("invoices").select("id, xero_invoice_id, invoice_number").eq("id", p.invoice_id).maybeSingle();
  let xeroInvoiceId = inv?.xero_invoice_id as string | null;
  if (!xeroInvoiceId) {
    await pushInvoice(s, p.invoice_id as string, actor);
    const { data: again } = await admin.from("invoices").select("xero_invoice_id").eq("id", p.invoice_id).maybeSingle();
    xeroInvoiceId = again?.xero_invoice_id ?? null;
  }
  if (!xeroInvoiceId) throw new Error("Invoice could not be created in Xero, so the payment was not posted");

  const accountCode = s.payment_accounts?.[String(p.payment_method)] ?? s.payment_accounts?.default;
  if (!accountCode) throw new Error(`No Xero bank account mapped for payment method "${p.payment_method}" — set it in Settings → Xero`);

  // Money kept as customer credit is posted by its credit entry, not against the invoice.
  const { data: kept } = await admin.from("customer_credit_ledger")
    .select("amount").eq("source_payment_id", p.id).eq("entry_type", "overpayment");
  const invoiceAmount = invoicePaymentAmount(Number(p.amount ?? 0), (kept ?? []).reduce((t: number, r: any) => t + Number(r.amount ?? 0), 0));
  if (invoiceAmount <= 0) return { skipped: true, reason: "Whole payment is held as customer credit" };

  const res = await xero(ctx, "Payments", {
    method: "PUT",
    body: {
      Payments: [{
        Invoice: { InvoiceID: xeroInvoiceId },
        Account: XERO_ID.test(accountCode) ? { AccountID: accountCode } : { Code: accountCode },
        Date: xeroDate(p.paid_at ?? new Date().toISOString()),
        Amount: invoiceAmount,
        Reference: p.payment_reference ?? undefined,
      }],
    },
  });
  const saved = res?.Payments?.[0];
  if (!saved?.PaymentID) throw new Error(`Xero did not return a payment: ${JSON.stringify(res).slice(0, 400)}`);

  await admin.from("payments").update({ xero_payment_id: saved.PaymentID }).eq("id", p.id);
  await logSync({ tenant_id: s.tenant_id, entity_type: "payment", entity_id: p.id, entity_label: inv?.invoice_number,
    action: "create", status: "success", xero_id: saved.PaymentID, triggered_by: actor });
  return { xero_id: saved.PaymentID };
}

// ---------- Credit notes ----------
async function pushCreditNote(s: Settings, creditNoteId: string, actor: string | null) {
  const ctx = { tenantId: s.xero_tenant_id! };
  const { data: cn, error } = await admin
    .from("credit_notes")
    .select("id, tenant_id, credit_note_number, status, issue_date, customer_id, invoice_id, total, xero_credit_note_id, credit_note_items(description, quantity, unit_price, line_total, sort_order)")
    .eq("id", creditNoteId).single();
  if (error || !cn) throw new Error(error?.message ?? "Credit note not found");
  if (!["issued", "applied"].includes(String(cn.status))) {
    await logSync({ tenant_id: s.tenant_id, entity_type: "credit_note", entity_id: cn.id, entity_label: cn.credit_note_number,
      action: "skip", status: "skipped", error_message: `Status ${cn.status} is not pushed`, triggered_by: actor });
    return { skipped: true };
  }

  const contactId = await ensureContact(s, cn.customer_id as string, actor);
  const lines = (cn.credit_note_items ?? [])
    .sort((a: any, b: any) => (a.sort_order ?? 0) - (b.sort_order ?? 0))
    .map((l: any) => ({
      Description: l.description || "Credit",
      Quantity: Number(l.quantity ?? 1),
      UnitAmount: Number(l.unit_price ?? 0),
      AccountCode: s.default_sales_account,
      TaxType: s.default_tax_type,
    }));
  if (!lines.length) {
    lines.push({ Description: `Credit note ${cn.credit_note_number}`, Quantity: 1, UnitAmount: Number(cn.total ?? 0), AccountCode: s.default_sales_account, TaxType: s.default_tax_type });
  }

  const payload: Record<string, unknown> = {
    Type: "ACCRECCREDIT",
    Contact: { ContactID: contactId },
    Date: xeroDate(cn.issue_date),
    CreditNoteNumber: cn.credit_note_number,
    LineAmountTypes: creditAmountType(cn.xero_credit_note_id, s.line_amount_type),
    Status: "AUTHORISED",
    LineItems: lines,
  };
  if (cn.xero_credit_note_id) payload.CreditNoteID = cn.xero_credit_note_id;

  const res = await xero(ctx, "CreditNotes", { method: "POST", body: { CreditNotes: [payload] } });
  const saved = res?.CreditNotes?.[0];
  if (!saved?.CreditNoteID) throw new Error(`Xero did not return a credit note: ${JSON.stringify(res).slice(0, 400)}`);

  await admin.from("credit_notes")
    .update({ xero_credit_note_id: saved.CreditNoteID, xero_credit_note_number: saved.CreditNoteNumber ?? cn.credit_note_number })
    .eq("id", cn.id);

  // Allocate to the originating invoice when we know it in Xero.
  // The part kept as customer credit stays on the note; its credit entry moves it to the credit account.
  const { data: keptRows } = await admin.from("customer_credit_ledger")
    .select("amount").eq("source_credit_note_id", cn.id).eq("entry_type", "credit_note_unapplied");
  const allocateAmount = creditNoteInvoiceAllocation(Number(cn.total ?? 0),
    (keptRows ?? []).reduce((t: number, r: any) => t + Number(r.amount ?? 0), 0));
  if (cn.invoice_id && allocateAmount > 0) {
    const { data: inv } = await admin.from("invoices").select("xero_invoice_id").eq("id", cn.invoice_id).maybeSingle();
    if (inv?.xero_invoice_id) {
      try {
        await xero(ctx, `CreditNotes/${saved.CreditNoteID}/Allocations`, {
          method: "PUT",
          body: { Allocations: [{ Invoice: { InvoiceID: inv.xero_invoice_id }, Amount: allocateAmount, Date: xeroDate(cn.issue_date) }] },
        });
      } catch (e) {
        await logSync({ tenant_id: s.tenant_id, entity_type: "credit_note", entity_id: cn.id, entity_label: cn.credit_note_number,
          action: "allocate", status: "error", error_message: String((e as Error).message), triggered_by: actor });
      }
    }
  }

  await logSync({ tenant_id: s.tenant_id, entity_type: "credit_note", entity_id: cn.id, entity_label: cn.credit_note_number,
    action: cn.xero_credit_note_id ? "update" : "create", status: "success", xero_id: saved.CreditNoteID, triggered_by: actor });
  return { xero_id: saved.CreditNoteID };
}

// ---------- Customer credit ----------
const CREDIT_ACCOUNT_MISSING = "No customer credit account chosen in Settings → Xero";
const DEAD_PAYMENT = ["failed", "cancelled", "voided", "refunded"];

/** One credit ledger entry becomes one Xero document against the customer credit account. */
async function pushCreditEntry(s: Settings, ledgerId: string, actor: string | null) {
  const { data: current, error: settingsError } = await admin.from("xero_settings")
    .select("sync_payments, credit_account, credit_sync_from").eq("tenant_id", s.tenant_id).maybeSingle();
  if (settingsError) throw new Error(settingsError.message);
  if (current?.sync_payments !== true) return { skipped: true, reason: PAYMENT_SYNC_DISABLED };
  const account = String(current?.credit_account ?? "").trim();
  if (!account) return { skipped: true, reason: CREDIT_ACCOUNT_MISSING };
  if (XERO_ID.test(account)) throw new Error("The customer credit account needs an account code in Xero");
  const ctx = { tenantId: s.xero_tenant_id! };

  const { data: e, error } = await admin.from("customer_credit_ledger")
    .select("id, tenant_id, customer_id, entry_type, amount, entry_date, notes, created_at, source_payment_id, source_invoice_id, source_credit_note_id, xero_synced_at")
    .eq("id", ledgerId).single();
  if (error || !e) throw new Error(error?.message ?? "Credit entry not found");
  if (e.tenant_id !== s.tenant_id) throw new Error("Credit entry belongs to another tenant");
  if (e.xero_synced_at) return { skipped: true, reason: "already in Xero" };
  const from = current?.credit_sync_from ? new Date(String(current.credit_sync_from)).getTime() : 0;
  if (new Date(String(e.created_at)).getTime() < from) {
    return { skipped: true, reason: "Credit entry is older than the date credit started syncing to Xero" };
  }

  const done = async (patch: Record<string, unknown>) => {
    const { error: upErr } = await admin.from("customer_credit_ledger")
      .update({ xero_synced_at: new Date().toISOString(), ...patch }).eq("id", e.id);
    if (upErr) throw new Error(upErr.message);
  };
  const skip = async (reason: string) => {
    await done({ xero_sync_note: reason });
    return { skipped: true, reason };
  };
  const creditAccount = { Code: account };
  const action = creditEntryAction(e as any);
  if (action.kind === "skip") return await skip(action.reason);

  if (action.kind === "receive") {
    const { data: p } = await admin.from("payments")
      .select("id, payment_method, payment_reference, paid_at, status").eq("id", e.source_payment_id).maybeSingle();
    if (!p) return await skip("The payment behind this credit no longer exists");
    if (DEAD_PAYMENT.includes(String(p.status))) return await skip(`Payment is ${p.status}`);
    const bank = s.payment_accounts?.[String(p.payment_method)] ?? s.payment_accounts?.default;
    if (!bank) return await skip(`No Xero bank account mapped for payment method "${p.payment_method}"`);
    const contactId = await ensureContact(s, e.customer_id as string, actor);
    const res = await xero(ctx, "BankTransactions", {
      method: "PUT",
      body: {
        BankTransactions: [{
          Type: "RECEIVE",
          Contact: { ContactID: contactId },
          BankAccount: XERO_ID.test(bank) ? { AccountID: bank } : { Code: bank },
          Date: xeroDate(p.paid_at ?? e.entry_date),
          Reference: p.payment_reference ?? "Customer credit",
          LineAmountTypes: "NoTax",
          Status: "AUTHORISED",
          LineItems: [{ Description: e.notes || "Payment held as customer credit", Quantity: 1, UnitAmount: action.amount, AccountCode: account }],
        }],
      },
    });
    const saved = res?.BankTransactions?.[0];
    if (!saved?.BankTransactionID) throw new Error(`Xero did not return a bank transaction: ${JSON.stringify(res).slice(0, 400)}`);
    await done({ xero_ref_id: saved.BankTransactionID, xero_amount: action.amount });
    await logSync({ tenant_id: s.tenant_id, entity_type: "credit_entry", entity_id: e.id, entity_label: "Payment held as credit",
      action: "create", status: "success", xero_id: saved.BankTransactionID, triggered_by: actor });
    return { xero_id: saved.BankTransactionID };
  }

  if (action.kind === "credit_note_to_credit") {
    let { data: cn } = await admin.from("credit_notes")
      .select("id, credit_note_number, xero_credit_note_id").eq("id", e.source_credit_note_id).maybeSingle();
    if (!cn) return await skip("The credit note behind this credit no longer exists");
    if (!cn.xero_credit_note_id) {
      await pushCreditNote(s, cn.id, actor);
      ({ data: cn } = await admin.from("credit_notes")
        .select("id, credit_note_number, xero_credit_note_id").eq("id", e.source_credit_note_id).maybeSingle());
    }
    if (!cn?.xero_credit_note_id) throw new Error("Credit note is not in Xero yet, so its credit was not moved");
    const res = await xero(ctx, "Payments", {
      method: "PUT",
      body: {
        Payments: [{
          CreditNote: { CreditNoteID: cn.xero_credit_note_id },
          Account: creditAccount,
          Date: xeroDate(e.entry_date),
          Amount: action.amount,
          Reference: `Held as customer credit (${cn.credit_note_number})`,
        }],
      },
    });
    const saved = res?.Payments?.[0];
    if (!saved?.PaymentID) throw new Error(`Xero did not return a payment: ${JSON.stringify(res).slice(0, 400)}`);
    await done({ xero_ref_id: saved.PaymentID, xero_amount: action.amount });
    await logSync({ tenant_id: s.tenant_id, entity_type: "credit_entry", entity_id: e.id, entity_label: `${cn.credit_note_number} held as credit`,
      action: "create", status: "success", xero_id: saved.PaymentID, triggered_by: actor });
    return { xero_id: saved.PaymentID };
  }

  // Credit used on, or returned from, an invoice.
  const { data: inv } = await admin.from("invoices")
    .select("id, invoice_number, xero_invoice_id").eq("id", e.source_invoice_id).maybeSingle();
  if (!inv) return await skip("The invoice behind this credit no longer exists");
  let xeroInvoiceId = inv.xero_invoice_id as string | null;
  if (!xeroInvoiceId) {
    await pushInvoice(s, inv.id as string, actor);
    const { data: again } = await admin.from("invoices").select("xero_invoice_id").eq("id", inv.id).maybeSingle();
    xeroInvoiceId = again?.xero_invoice_id ?? null;
  }
  if (!xeroInvoiceId) throw new Error("Invoice could not be created in Xero, so its credit was not posted");

  const { data: rows, error: rowsErr } = await admin.from("customer_credit_ledger")
    .select("id, amount, xero_ref_id, xero_amount, created_at")
    .eq("source_invoice_id", inv.id).eq("entry_type", "allocation")
    .gte("created_at", new Date(from).toISOString())
    .order("created_at", { ascending: false });
  if (rowsErr) throw new Error(rowsErr.message);
  const pushed = (rows ?? []).filter((r: any) => r.xero_ref_id && Number(r.xero_amount ?? 0) > 0);
  const plan = invoiceCreditAdjustment(
    (rows ?? []).map((r: any) => Number(r.amount ?? 0)),
    pushed.map((r: any) => ({ id: r.id as string, xero_amount: Number(r.xero_amount) })),
  );

  for (const id of plan.remove) {
    const row = pushed.find((r: any) => r.id === id)!;
    await xero(ctx, `Payments/${row.xero_ref_id}`, { method: "POST", body: { Status: "DELETED" } });
    const { error: clrErr } = await admin.from("customer_credit_ledger")
      .update({ xero_ref_id: null, xero_amount: null, xero_sync_note: "Credit returned — Xero payment removed" }).eq("id", id);
    if (clrErr) throw new Error(clrErr.message);
    await logSync({ tenant_id: s.tenant_id, entity_type: "credit_entry", entity_id: id, entity_label: `${inv.invoice_number} credit returned`,
      action: "delete", status: "success", xero_id: row.xero_ref_id, triggered_by: actor });
    await pace();
  }

  if (plan.post <= 0) {
    await done({ xero_sync_note: plan.remove.length ? "Credit returned" : "Nothing further to post" });
    return { skipped: true, reason: plan.remove.length ? "Credit returned in Xero" : "Credit already matches Xero" };
  }
  const res = await xero(ctx, "Payments", {
    method: "PUT",
    body: {
      Payments: [{
        Invoice: { InvoiceID: xeroInvoiceId },
        Account: creditAccount,
        Date: xeroDate(e.entry_date),
        Amount: plan.post,
        Reference: "Customer credit",
      }],
    },
  });
  const saved = res?.Payments?.[0];
  if (!saved?.PaymentID) throw new Error(`Xero did not return a payment: ${JSON.stringify(res).slice(0, 400)}`);
  await done({ xero_ref_id: saved.PaymentID, xero_amount: plan.post });
  await logSync({ tenant_id: s.tenant_id, entity_type: "credit_entry", entity_id: e.id, entity_label: `${inv.invoice_number} paid from credit`,
    action: "create", status: "success", xero_id: saved.PaymentID, triggered_by: actor });
  return { xero_id: saved.PaymentID };
}

const QUOTE_STATUS: Record<string, string> = { draft: "DRAFT", sent: "SENT", accepted: "ACCEPTED", declined: "DECLINED", expired: "SENT" };

/** App quotes are mirrored to Xero so numbers stay unique if staff ever quote manually there. */
async function pushQuote(s: Settings, estimateId: string, actor: string | null) {
  const ctx = { tenantId: s.xero_tenant_id! };
  const { data: q, error } = await admin.from("estimates")
    .select("id, tenant_id, estimate_number, status, issue_date, expiry_date, customer_id, total, created_via, xero_quote_id, estimate_items(description, quantity, unit_price, sort_order)")
    .eq("id", estimateId).single();
  if (error || !q) throw new Error(error?.message ?? "Quote not found");
  const log = (row: Record<string, unknown>) => logSync({ tenant_id: s.tenant_id, entity_type: "quote", entity_id: q.id, entity_label: q.estimate_number, triggered_by: actor, ...row });
  if (q.created_via === "hotel_sheet_import") { await log({ action: "skip", status: "skipped", error_message: "Imported from Xero; already there" }); return { skipped: true }; }
  const target = QUOTE_STATUS[String(q.status)];
  if (!target) { await log({ action: "skip", status: "skipped", error_message: `Status ${q.status} is not pushed` }); return { skipped: true }; }

  // A manual Xero quote may already hold our number: move ours to the next free one.
  if (!q.xero_quote_id) {
    for (let i = 0; i < 50; i++) {
      const hit = await xero(ctx, `Quotes?QuoteNumber=${encodeURIComponent(q.estimate_number)}`);
      if (!(hit?.Quotes ?? []).some((x: any) => x.QuoteNumber === q.estimate_number)) break;
      const { data: num, error: nErr } = await admin.rpc("next_estimate_number", { target_tenant_id: s.tenant_id });
      if (nErr || !num) throw new Error(nErr?.message ?? "Could not allocate a new quote number");
      const taken = q.estimate_number;
      const { error: uErr } = await admin.from("estimates").update({ estimate_number: num }).eq("id", q.id);
      if (uErr) throw new Error(`Renumber failed: ${uErr.message}`);
      q.estimate_number = num as string;
      await log({ action: "renumber", status: "success", error_message: `${taken} already exists in Xero; renumbered to ${num}` });
    }
  }

  let current: string | null = null;
  if (q.xero_quote_id) {
    const got = await xero(ctx, `Quotes/${q.xero_quote_id}`);
    current = got?.Quotes?.[0]?.Status ?? null;
  }
  const contactId = await ensureContact(s, q.customer_id as string, actor);
  const lines = (q.estimate_items ?? [])
    .sort((a: any, b: any) => (a.sort_order ?? 0) - (b.sort_order ?? 0))
    .map((l: any) => ({ Description: l.description || "Service", Quantity: Number(l.quantity ?? 1), UnitAmount: Number(l.unit_price ?? 0), AccountCode: s.default_sales_account, TaxType: s.default_tax_type }));
  if (!lines.length) lines.push({ Description: `Quote ${q.estimate_number}`, Quantity: 1, UnitAmount: Number(q.total ?? 0), AccountCode: s.default_sales_account, TaxType: s.default_tax_type });

  const post = async (body: Record<string, unknown>) => {
    const res = await xero(ctx, "Quotes", { method: "POST", body: { Quotes: [body] } });
    const saved = res?.Quotes?.[0];
    if (!saved?.QuoteID) throw new Error(`Xero did not return a quote: ${JSON.stringify(res).slice(0, 400)}`);
    return saved;
  };
  // Every post carries the full quote: Xero renumbers or resets fields that are omitted.
  // Content is editable only while DRAFT/SENT; statuses step DRAFT -> SENT -> final.
  const editable = !current || current === "DRAFT" || current === "SENT";
  const full: Record<string, unknown> = {
    Contact: { ContactID: contactId }, Date: xeroDate(q.issue_date), QuoteNumber: q.estimate_number,
    Reference: `${q.estimate_number} (Sloppy Kisses app)`, ExpiryDate: q.expiry_date ? xeroDate(q.expiry_date) : undefined,
    LineAmountTypes: s.line_amount_type, ...(editable ? { LineItems: lines } : {}),
  };
  const steps = quotePushSteps(current, target);
  let id: string | null = q.xero_quote_id;
  let saved: any = { QuoteID: id };
  for (const st of steps) {
    saved = await post({ ...full, ...(id ? { QuoteID: id } : {}), ...(st ? { Status: st } : {}) });
    id = saved.QuoteID;
  }

  await admin.from("estimates").update({ xero_quote_id: saved.QuoteID }).eq("id", q.id);
  await log({ action: q.xero_quote_id ? "update" : "create", status: "success", xero_id: saved.QuoteID });
  return { xero_id: saved.QuoteID };
}

async function pushOne(s: Settings, type: string, id: string, actor: string | null) {
  if (type === "customer") return await pushCustomer(s, id, actor);
  if (type === "invoice") return await pushInvoice(s, id, actor);
  if (type === "payment") return await withPaymentSync(s, () => pushPayment(s, id, actor));
  if (type === "credit_note") return await pushCreditNote(s, id, actor);
  if (type === "credit_entry") return await withPaymentSync(s, () => pushCreditEntry(s, id, actor));
  if (type === "quote") return await pushQuote(s, id, actor);
  throw new Error(`Unknown entity type ${type}`);
}

// ---------- Contact reconciliation ----------
const norm = (v: unknown) => String(v ?? "").trim().toLowerCase();
const digits = (v: unknown) => String(v ?? "").replace(/\D/g, "").slice(-9);
/** Quote a value for a PostgREST `in.(...)` list. */
const quoteIn = (v: string) => `"${String(v).replace(/["\\]/g, "")}"`;

/**
 * Pull a slice of Xero contacts into staging. Resumable: a few pages per call so
 * the worker never runs out of memory/CPU on large orgs. Returns next_page.
 */
async function pullContacts(s: Settings, actor: string | null, startPage = 1, maxPages = 1) {
  const ctx = { tenantId: s.xero_tenant_id! };
  let pulled = 0;
  let nextPage: number | null = null;
  for (let i = 0; i < maxPages; i++) {
    const page = startPage + i;
    const res = await xero(ctx, `Contacts?page=${page}&includeArchived=false`);
    const batch = res?.Contacts ?? [];
    if (!batch.length) { nextPage = null; break; }
    const rows = batch.map((c: any) => {
      const addr = (c.Addresses ?? []).find((a: any) => a.AddressLine1 || a.City || a.PostalCode) ?? {};
      return {
        tenant_id: s.tenant_id,
        xero_contact_id: c.ContactID,
        name: c.Name ?? null,
        first_name: c.FirstName ?? null,
        last_name: c.LastName ?? null,
        email: c.EmailAddress ?? null,
        phone: (c.Phones ?? []).map((p: any) => p.PhoneNumber).filter(Boolean)[0] ?? null,
        account_number: c.AccountNumber ?? null,
        contact_status: c.ContactStatus ?? null,
        address_line_1: addr.AddressLine1 ?? null,
        address_line_2: addr.AddressLine2 ?? null,
        city: addr.City ?? null,
        province: addr.Region ?? null,
        postcode: addr.PostalCode ?? null,
        pulled_at: new Date().toISOString(),
      };
    });
    const { error } = await admin.from("xero_contacts_staging")
      .upsert(rows, { onConflict: "tenant_id,xero_contact_id" });
    if (error) throw new Error(error.message);
    pulled += rows.length;
    if (batch.length < 100) { nextPage = null; break; }
    nextPage = page + 1;
    await pace();
  }

  if (!nextPage) {
    await logSync({
      tenant_id: s.tenant_id, entity_type: "contact", action: "pull", status: "success",
      entity_label: `contact pull finished (last page ${startPage + maxPages - 1})`, triggered_by: actor,
    });
  }
  return { pulled, next_page: nextPage };
}

/** Score a batch of staged contacts against customers. Resumable via cursor. */
async function autoMatchContacts(s: Settings, cursor: string | null = null, limit = 100) {
  let q = admin.from("xero_contacts_staging")
    .select("id, xero_contact_id, name, email, phone, account_number, matched_customer_id, match_state")
    .eq("tenant_id", s.tenant_id).eq("match_state", "unmatched")
    .order("id", { ascending: true }).limit(limit);
  if (cursor) q = q.gt("id", cursor);
  const { data: staged } = await q;
  if (!staged?.length) return { matched: 0, next_cursor: null as string | null };

  // Only load the customers that could match this batch — loading all 4k rows
  // per call blew the worker's memory budget (and hit PostgREST's 1000-row cap).
  const numbers = staged.map((r) => r.account_number).filter(Boolean) as string[];
  const emails = staged.map((r) => r.email).filter(Boolean) as string[];
  const names = staged.map((r) => r.name).filter(Boolean) as string[];
  const filters: string[] = [];
  if (numbers.length) filters.push(`customer_number.in.(${numbers.map(quoteIn).join(",")})`);
  if (emails.length) filters.push(`email.in.(${emails.map(quoteIn).join(",")})`);
  if (names.length) filters.push(`full_name.in.(${names.map(quoteIn).join(",")})`);
  let cq = admin.from("customers")
    .select("id, customer_number, full_name, first_name, last_name, email, mobile, phone_alt")
    .eq("tenant_id", s.tenant_id).neq("status", "archived").limit(1000);
  if (filters.length) cq = cq.or(filters.join(","));
  const { data: customers } = await cq;

  const byNumber = new Map<string, string>();
  const byEmail = new Map<string, string>();
  const byPhone = new Map<string, string>();
  const byName = new Map<string, string>();
  for (const c of customers ?? []) {
    if (c.customer_number) byNumber.set(norm(c.customer_number), c.id);
    if (c.email) byEmail.set(norm(c.email), c.id);
    for (const p of [c.mobile, c.phone_alt]) if (digits(p).length >= 8) byPhone.set(digits(p), c.id);
    const n = norm(c.full_name || [c.first_name, c.last_name].filter(Boolean).join(" "));
    if (n) byName.set(n, c.id);
  }

  let matched = 0;
  const updates: any[] = [];
  for (const row of staged) {
    let customerId: string | null = null;
    let type: string | null = null;
    if (row.account_number && byNumber.has(norm(row.account_number))) {
      customerId = byNumber.get(norm(row.account_number))!; type = "account_number";
    } else if (row.email && byEmail.has(norm(row.email))) {
      customerId = byEmail.get(norm(row.email))!; type = "email";
    } else if (digits(row.phone).length >= 8 && byPhone.has(digits(row.phone))) {
      customerId = byPhone.get(digits(row.phone))!; type = "phone";
    } else if (row.name && byName.has(norm(row.name))) {
      customerId = byName.get(norm(row.name))!; type = "name";
    }
    if (!customerId) continue;
    updates.push({
      id: row.id,
      tenant_id: s.tenant_id,
      xero_contact_id: row.xero_contact_id,
      matched_customer_id: customerId,
      match_type: type,
      // Account number and email are safe to trust; name/phone need a human eye.
      match_state: type === "account_number" || type === "email" ? "suggested" : "review",
    });
    matched++;
  }
  if (updates.length) {
    const { error } = await admin.from("xero_contacts_staging").upsert(updates, { onConflict: "id" });
    if (error) throw new Error(error.message);
  }
  return { matched, next_cursor: staged.length < limit ? null : staged[staged.length - 1].id };
}

/** Confirm links: write the Xero contact id onto the customer and push SK numbers back. */
async function linkContacts(s: Settings, stagingIds: string[], actor: string | null) {
  const ctx = { tenantId: s.xero_tenant_id! };
  // Hard cap per invocation — the browser chunks larger selections. Doing
  // hundreds of sequential round-trips here blew the 150s idle timeout.
  const ids = stagingIds.slice(0, 50);
  const remaining = stagingIds.length - ids.length;
  const { data: rows } = await admin.from("xero_contacts_staging")
    .select("id, xero_contact_id, matched_customer_id, name")
    .eq("tenant_id", s.tenant_id).in("id", ids);

  const usable = (rows ?? []).filter((r) => r.matched_customer_id);
  const customerIds = usable.map((r) => r.matched_customer_id as string);
  const { data: custs } = customerIds.length
    ? await admin.from("customers").select("id, customer_number").in("id", customerIds)
    : { data: [] as any[] };
  const numberById = new Map<string, string>((custs ?? []).map((c: any) => [c.id, c.customer_number]));

  // Parallel, bounded writes instead of one round-trip per row per step.
  await Promise.all(usable.map((r) =>
    admin.from("customers").update({ xero_customer_id: r.xero_contact_id }).eq("id", r.matched_customer_id!)
  ));
  if (usable.length) {
    await admin.from("xero_contacts_staging").update({ match_state: "linked" })
      .in("id", usable.map((r) => r.id));
  }
  const contactUpdates = usable
    .filter((r) => numberById.get(r.matched_customer_id as string))
    .map((r) => ({ ContactID: r.xero_contact_id, AccountNumber: numberById.get(r.matched_customer_id as string) }));
  const linked = usable.length;

  // Keep the SK customer number visible in Xero as the account number.
  for (let i = 0; i < contactUpdates.length; i += 50) {
    try {
      await xero(ctx, "Contacts", { method: "POST", body: { Contacts: contactUpdates.slice(i, i + 50) } });
      await pace();
    } catch (e) {
      await logSync({ tenant_id: s.tenant_id, entity_type: "contact", action: "account_number", status: "error",
        error_message: String((e as Error).message), triggered_by: actor });
    }
  }

  await logSync({ tenant_id: s.tenant_id, entity_type: "contact", action: "link", status: "success",
    entity_label: `${linked} contacts linked`, triggered_by: actor });
  return { linked, remaining };
}

/** Head-count helper: returns the row count without pulling rows. */
async function countRows(table: string, apply: (q: any) => any) {
  const { count } = await apply(admin.from(table).select("id", { count: "exact", head: true }));
  return count ?? 0;
}

/**
 * Read-only three-way reconciliation between the Xero contact base and our
 * customers. Nothing is written — this is the picture you take to the owner
 * before committing any links.
 */
async function reconcileReport(s: Settings) {
  const t = s.tenant_id;
  const st = (fn: (q: any) => any) => countRows("xero_contacts_staging", (q) => fn(q.eq("tenant_id", t)));
  const cu = (fn: (q: any) => any) => countRows("customers", (q) => fn(q.eq("tenant_id", t).neq("status", "archived")));

  const [
    xeroTotal, byAccount, byEmail, byName, byPhone,
    linked, ignored, xeroOnly, review, suggested,
    skTotal, skLinked, skNoEmail,
  ] = await Promise.all([
    st((q) => q),
    st((q) => q.eq("match_type", "account_number")),
    st((q) => q.eq("match_type", "email")),
    st((q) => q.eq("match_type", "name")),
    st((q) => q.eq("match_type", "phone")),
    st((q) => q.eq("match_state", "linked")),
    st((q) => q.eq("match_state", "ignored")),
    st((q) => q.eq("match_state", "unmatched")),
    st((q) => q.eq("match_state", "review")),
    st((q) => q.eq("match_state", "suggested")),
    cu((q) => q),
    cu((q) => q.not("xero_customer_id", "is", null)),
    cu((q) => q.is("email", null)),
  ]);

  return {
    xero_contacts: xeroTotal,
    matched_account_number: byAccount,
    matched_email: byEmail,
    matched_name: byName,
    matched_phone: byPhone,
    suggested,
    review,
    linked,
    ignored,
    xero_only: xeroOnly,
    sk_customers: skTotal,
    sk_linked: skLinked,
    sk_only: Math.max(0, skTotal - skLinked),
    sk_without_email: skNoEmail,
  };
}

/** Park contacts we never want to see again (junk, archived, duplicates). */
async function ignoreContacts(s: Settings, stagingIds: string[]) {
  const ids = stagingIds.slice(0, 500);
  const { error } = await admin.from("xero_contacts_staging")
    .update({ match_state: "ignored", matched_customer_id: null, match_type: null })
    .eq("tenant_id", s.tenant_id).in("id", ids);
  if (error) throw new Error(error.message);
  return { ignored: ids.length, remaining: stagingIds.length - ids.length };
}

/**
 * Create SK customers from Xero-only contacts, then push the new SK number
 * back to Xero as the account number so both sides share an identifier.
 */
async function importContacts(s: Settings, stagingIds: string[], actor: string | null) {
  const ctx = { tenantId: s.xero_tenant_id! };
  const ids = stagingIds.slice(0, 40);
  const remaining = stagingIds.length - ids.length;
  const { data: rows } = await admin.from("xero_contacts_staging")
    .select("*").eq("tenant_id", s.tenant_id).in("id", ids);

  const batch = `xero-import-${new Date().toISOString().slice(0, 10)}`;
  let imported = 0, relinked = 0, skipped = 0;
  const accountUpdates: any[] = [];
  const errors: Array<{ id: string; error: string }> = [];

  for (const r of rows ?? []) {
    try {
      const email = r.email ? String(r.email).trim().toLowerCase() : null;
      // Duplicate guard: never create a second customer for an email we hold.
      if (email) {
        const { data: existing } = await admin.from("customers")
          .select("id, customer_number").eq("tenant_id", s.tenant_id).ilike("email", email).limit(1).maybeSingle();
        if (existing) {
          await admin.from("customers").update({ xero_customer_id: r.xero_contact_id }).eq("id", existing.id);
          await admin.from("xero_contacts_staging")
            .update({ matched_customer_id: existing.id, match_type: "email", match_state: "linked" }).eq("id", r.id);
          if (existing.customer_number) {
            accountUpdates.push({ ContactID: r.xero_contact_id, AccountNumber: existing.customer_number });
          }
          relinked++;
          continue;
        }
      }

      const fullName = (r.name || [r.first_name, r.last_name].filter(Boolean).join(" ") || email || "").trim();
      if (!fullName) { skipped++; continue; }

      const { data: number, error: numErr } = await admin.rpc("next_customer_number", { target_tenant_id: s.tenant_id });
      if (numErr) throw new Error(numErr.message);

      const { data: created, error: insErr } = await admin.from("customers").insert({
        tenant_id: s.tenant_id,
        customer_number: number,
        full_name: fullName,
        first_name: r.first_name ?? null,
        last_name: r.last_name ?? null,
        email,
        mobile: r.phone ?? null,
        address_line_1: r.address_line_1 ?? null,
        address_line_2: r.address_line_2 ?? null,
        city: r.city ?? null,
        province: r.province ?? null,
        postcode: r.postcode ?? null,
        xero_customer_id: r.xero_contact_id,
        import_source: "xero",
        import_batch: batch,
        imported_at: new Date().toISOString(),
        notes_internal: email ? null : "Imported from Xero without an email address — details need completing.",
      }).select("id").single();
      if (insErr) throw new Error(insErr.message);

      await admin.from("xero_contacts_staging")
        .update({ matched_customer_id: created.id, match_type: "imported", match_state: "linked" }).eq("id", r.id);
      accountUpdates.push({ ContactID: r.xero_contact_id, AccountNumber: number });
      imported++;
    } catch (e) {
      errors.push({ id: r.id, error: String((e as Error).message) });
    }
  }

  for (let i = 0; i < accountUpdates.length; i += 50) {
    try {
      await xero(ctx, "Contacts", { method: "POST", body: { Contacts: accountUpdates.slice(i, i + 50) } });
      await pace();
    } catch (e) {
      await logSync({ tenant_id: s.tenant_id, entity_type: "contact", action: "account_number", status: "error",
        error_message: String((e as Error).message), triggered_by: actor });
    }
  }

  await logSync({ tenant_id: s.tenant_id, entity_type: "contact", action: "import", status: errors.length ? "error" : "success",
    entity_label: `${imported} imported, ${relinked} relinked`, triggered_by: actor,
    error_message: errors.length ? errors.map((e) => e.error).join("; ").slice(0, 900) : null });

  return { imported, relinked, skipped, errors, remaining };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return j(405, { error: "Method not allowed" });

  let body: any;
  try { body = await req.json(); } catch { return j(400, { error: "Invalid JSON" }); }
  const action: string = body?.action ?? "";
  const tenantId: string | undefined = body?.tenant_id;
  if (!tenantId) return j(400, { error: "tenant_id required" });

  // Auth: service-role (cron/worker) calls skip the permission check.
  const authHeader = req.headers.get("Authorization") ?? "";
  const token = authHeader.replace("Bearer ", "");
  let actor: string | null = null;
  const cronSecret = Deno.env.get("XERO_CRON_SECRET");
  const isCronCall = Boolean(cronSecret) && req.headers.get("x-cron-secret") === cronSecret;
  const isServiceCall = token === SERVICE_KEY || isCronCall;
  // The scheduled drain may only run the queue — never arbitrary pushes.
  if (isCronCall && action !== "run_queue") return j(403, { error: "Scheduled calls may only run the queue" });
  if (!isServiceCall) {
    if (!token) return j(401, { error: "Unauthorized" });
    const asUser = createClient(SUPABASE_URL, ANON_KEY, { global: { headers: { Authorization: authHeader } } });
    const { data: userData, error: authErr } = await asUser.auth.getUser(token);
    if (authErr || !userData?.user) {
      console.error("auth check failed", { hasToken: Boolean(token), tokenLen: token.length, authErr: authErr?.message });
      return j(401, { error: "Unauthorized" });
    }
    const userId = userData.user.id;
    const { data: prof } = await admin.from("profiles").select("id, user_type").eq("user_id", userId).maybeSingle();
    actor = prof?.id ?? null;
    if (prof?.user_type !== "platform") {
      const { data: allowed } = await asUser.rpc("user_has_permission", { target_tenant_id: tenantId, permission_code: "settings.xero.manage" });
      if (!allowed) return j(403, { error: "You do not have permission to manage the Xero integration" });
    }
  }

  try {
    if (action === "connections") {
      const conns = await xeroConnections();
      return j(200, { connections: conns });
    }

    if (action === "test") {
      const s = await getSettings(tenantId);
      const org = await xero({ tenantId: s.xero_tenant_id! }, "Organisation");
      const name = org?.Organisations?.[0]?.Name ?? "Unknown";
      await admin.from("xero_settings")
        .update({ last_test_at: new Date().toISOString(), last_test_result: `Connected to ${name}` })
        .eq("tenant_id", tenantId);
      return j(200, { ok: true, organisation: name });
    }

    if (action === "push") {
      const s = await getSettings(tenantId);
      const type: string = body?.entity_type;
      const requestedIds: string[] = body?.entity_ids ?? (body?.entity_id ? [body.entity_id] : []);
      if (!type || !requestedIds.length) return j(400, { error: "entity_type and entity_id(s) required" });
      // An invoice can require several Xero and database round-trips (contact,
      // item lookup, invoice write and logging). Keep each HTTP invocation well
      // below Supabase's idle timeout; callers continue in chunks. We also stop
      // early on a wall-clock budget so the function always answers.
      const ids = requestedIds.slice(0, type === "invoice" ? 2 : 5);
      const deadline = Date.now() + 60_000;
      const results: any[] = [];
      let stoppedEarly = false;
      for (const id of ids) {
        if (Date.now() > deadline) { stoppedEarly = true; break; }
        try {
          const r = await pushOne(s, type, id, actor);
          if ((type === "payment" || type === "credit_entry") && typeof r === "object" && r?.skipped) {
            await logSync({ tenant_id: tenantId, entity_type: type, entity_id: id, action: "skip", status: "skipped", error_message: (r as any).reason ?? "Not pushed", triggered_by: actor });
          }
          results.push({ id, ok: true, ...(typeof r === "object" ? r : { xero_id: r }) });
          await pace();
        } catch (e) {
          const msg = String((e as Error).message);
          results.push({ id, ok: false, error: msg });
          await logSync({ tenant_id: tenantId, entity_type: type, entity_id: id, action: "push", status: "error", error_message: msg, triggered_by: actor });
          if (msg.includes("[429]")) break; // back off; the rest stay for a retry
        }
      }
      const attempted = results.length;
      return j(200, {
        results,
        succeeded: results.filter((r) => r.ok).length,
        failed: results.filter((r) => !r.ok).length,
        stopped_early: stoppedEarly,
        remaining: Math.max(0, requestedIds.length - attempted),
      });
    }

    if (action === "tax_rates") {
      const s = await getSettings(tenantId);
      const res = await xero({ tenantId: s.xero_tenant_id! }, "TaxRates");
      const rates = (res?.TaxRates ?? [])
        .filter((r: any) => r.Status === "ACTIVE" && r.CanApplyToRevenue)
        .map((r: any) => ({ name: r.Name, taxType: r.TaxType, rate: Number(r.DisplayTaxRate ?? 0) }));
      return j(200, { rates });
    }

    if (action === "push_item_codes") {
      const s = await getSettings(tenantId);
      return j(200, await pushItemCodes(s, actor));
    }

    if (action === "bank_accounts") {
      const s = await getSettings(tenantId);
      const res = await xero({ tenantId: s.xero_tenant_id! }, "Accounts");
      const accounts = (res?.Accounts ?? [])
        // Payments must land in real bank accounts. Many Xero bank accounts have no
        // code, so those are identified by their AccountID instead.
        .filter((a: any) => a.Status === "ACTIVE" && a.Type === "BANK")
        .map((a: any) => ({
          code: String(a.Code ?? "") || String(a.AccountID ?? ""),
          displayCode: String(a.Code ?? ""),
          name: String(a.Name ?? ""),
          type: String(a.Type ?? ""),
        }))
        .filter((a: any) => a.code)
        .sort((x: any, y: any) => x.name.localeCompare(y.name));
      return j(200, { accounts });
    }

    if (action === "accounts") {
      const s = await getSettings(tenantId);
      const res = await xero({ tenantId: s.xero_tenant_id! }, "Accounts");
      const accounts = (res?.Accounts ?? [])
        .filter((a: any) => a.Status === "ACTIVE")
        .map((a: any) => ({
          code: String(a.Code ?? ""),
          name: String(a.Name ?? ""),
          type: String(a.Type ?? ""),
          accountClass: String(a.Class ?? ""),
          paymentsEnabled: a.EnablePaymentsToAccount === true,
        }))
        .filter((a: any) => a.code);
      return j(200, { accounts });
    }

    if (action === "pull_contacts") {
      const s = await getSettings(tenantId);
      const startPage = Math.max(1, Number(body?.page ?? 1));
      return j(200, await pullContacts(s, actor, startPage));
    }

    if (action === "match_contacts") {
      const s = await getSettings(tenantId);
      return j(200, await autoMatchContacts(s, body?.cursor ?? null));
    }

    if (action === "link_contacts") {
      const s = await getSettings(tenantId);
      const ids: string[] = body?.staging_ids ?? [];
      if (!ids.length) return j(400, { error: "staging_ids required" });
      return j(200, await linkContacts(s, ids, actor));
    }

    if (action === "reconcile_report") {
      const s = await getSettings(tenantId);
      return j(200, await reconcileReport(s));
    }

    if (action === "import_contacts") {
      const s = await getSettings(tenantId);
      const ids: string[] = body?.staging_ids ?? [];
      if (!ids.length) return j(400, { error: "staging_ids required" });
      return j(200, await importContacts(s, ids, actor));
    }

    if (action === "ignore_contacts") {
      const s = await getSettings(tenantId);
      const ids: string[] = body?.staging_ids ?? [];
      if (!ids.length) return j(400, { error: "staging_ids required" });
      return j(200, await ignoreContacts(s, ids));
    }

    if (action === "run_queue") {
      const s = await getSettings(tenantId);
      // Queue items execute the same multi-call Xero workflow as manual pushes.
      // Process a short slice so the request always returns before the edge
      // runtime's idle timeout; subsequent runs drain the remaining rows.
      const limit = Math.min(Math.max(1, Number(body?.limit ?? 5)), 5);
      const deadline = Date.now() + 60_000;
      const { data: items } = await admin.from("xero_sync_queue")
        .select("*").eq("tenant_id", tenantId).eq("status", "pending")
        .lte("run_after", new Date().toISOString())
        .order("created_at", { ascending: true }).limit(limit);
      let done = 0, failed = 0;
      for (const item of items ?? []) {
        if (Date.now() > deadline) break;
        try {
          const result = await pushOne(s, item.entity_type, item.entity_id, null);
          const skipped = typeof result === "object" && result?.skipped;
          if (skipped && (item.entity_type === "payment" || item.entity_type === "credit_entry")) {
            await logSync({ tenant_id: tenantId, entity_type: item.entity_type, entity_id: item.entity_id, action: "skip", status: "skipped", error_message: (result as any).reason ?? "Not pushed" });
          }
          await admin.from("xero_sync_queue").update({ status: "done", last_error: skipped ? item.last_error : null }).eq("id", item.id);
          done++;
        } catch (e) {
          const msg = String((e as Error).message);
          const attempts = (item.attempts ?? 0) + 1;
          await admin.from("xero_sync_queue").update({
            status: attempts >= 5 ? "failed" : "pending",
            attempts,
            last_error: msg,
            run_after: new Date(Date.now() + Math.min(attempts, 5) * 5 * 60_000).toISOString(),
          }).eq("id", item.id);
          await logSync({ tenant_id: tenantId, entity_type: item.entity_type, entity_id: item.entity_id, action: "queue", status: "error", error_message: msg });
          failed++;
          if (msg.includes("[429]")) break;
        }
      }
      return j(200, { processed: (items ?? []).length, done, failed });
    }

    return j(400, { error: `Unknown action "${action}"` });
  } catch (e) {
    const msg = String((e as Error).message);
    await logSync({ tenant_id: tenantId, entity_type: "system", action, status: "error", error_message: msg, triggered_by: actor });
    return j(400, { error: msg });
  }
});
