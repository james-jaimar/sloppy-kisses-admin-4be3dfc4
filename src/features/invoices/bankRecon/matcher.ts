/** Rule-based (no AI) matching of bank credits to invoices. Only exact, unambiguous matches are auto-matched. */
export type MatchStatus = "matched" | "already_recorded" | "merchant_payout" | "needs_manual";

export interface MInvoice { id: string; invoice_number: string | null; xero_invoice_number?: string | null; customer_id: string; booking_id: string | null; total: number; balance_due: number; status: string; }
export interface MEstimate { estimate_number: string | null; booking_id: string | null; customer_id: string | null; }
export interface MCustomer { id: string; first_name: string | null; last_name: string | null; customer_number: string | null; }
export interface MPet { customer_id: string; name: string | null; }
export interface MPayment { invoice_id: string | null; customer_id: string | null; amount: number; paid_at: string; payment_method?: string; }
export interface MLine { id: string; txn_date: string; description: string; amount: number; source?: string; }
export interface MatchResult { status: MatchStatus; reason: string; invoice_id: string | null; customer_id: string | null; }
export interface MatchData { invoices: MInvoice[]; estimates: MEstimate[]; customers: MCustomer[]; pets: MPet[]; payments: MPayment[]; }

const OPEN = new Set(["issued", "sent", "part_paid", "overdue"]);
const STOP = new Set("fnb app payment from magtape credit payshap int banking pmt frm absa bank capitec nedbank standard investec tyme discovery african ob inv invoice quote daycare hotel groom grooming mobile dog cat stay deposit balance transfer the and for ref sloppy kisses mrs mr ms dr".split(" "));
const MERCHANT = /\b(yoco|payfast|merchant|batch settle|snapscan|zapper)\b/i;

const cents = (n: number) => Math.round(Number(n) * 100);
const digits = (s: string | null | undefined) => (s ?? "").replace(/\D/g, "").replace(/^0+/, "");
const words = (s: string) => s.toLowerCase().split(/[^a-z]+/).filter((w) => w.length >= 3 && !STOP.has(w));
const daysApart = (a: string, b: string) => Math.abs(new Date(a.slice(0, 10)).getTime() - new Date(b.slice(0, 10)).getTime()) / 86400000;

export function extractRefs(desc: string) {
  const quotes = [...desc.matchAll(/qu[\s\-#:]*0*(\d{3,5})/gi)].map((m) => m[1]);
  const sks = [...desc.matchAll(/\bsk[\s\-#:]*0*(\d{2,5})\b/gi)].map((m) => m[1]);
  const stripped = desc.replace(/qu[\s\-#:]*\d+/gi, " ").replace(/\bsk[\s\-#:]*\d+/gi, " ");
  const invoices = [...stripped.matchAll(/(?:^|[^\d])([67]\d{4})(?!\d)/g)].map((m) => m[1]);
  return { invoices: [...new Set(invoices)], quotes: [...new Set(quotes)], sks: [...new Set(sks)] };
}

export function createMatcher(data: MatchData) {
  const byNumber = new Map<string, MInvoice>();
  for (const i of data.invoices) {
    for (const n of [i.invoice_number, i.xero_invoice_number]) if (digits(n)) byNumber.set(digits(n), i);
  }
  const estByNumber = new Map(data.estimates.filter((e) => digits(e.estimate_number)).map((e) => [digits(e.estimate_number), e]));
  const custBySk = new Map(data.customers.filter((c) => digits(c.customer_number)).map((c) => [digits(c.customer_number), c]));
  const remaining = new Map(data.invoices.map((i) => [i.id, cents(i.balance_due)]));
  const usedPayments = new Set<MPayment>();
  const petsByCustomer = new Map<string, string[]>();
  for (const p of data.pets) if (p.name) petsByCustomer.set(p.customer_id, [...(petsByCustomer.get(p.customer_id) ?? []), p.name.toLowerCase()]);
  const petNameCount = new Map<string, number>();
  for (const p of data.pets) { const n = (p.name ?? "").toLowerCase(); if (n) petNameCount.set(n, (petNameCount.get(n) ?? 0) + 1); }

  const openFor = (inv: MInvoice) => OPEN.has(inv.status) && (remaining.get(inv.id) ?? 0) > 0;

  function alreadyRecorded(line: MLine, invs: MInvoice[], customerIds: string[]): MPayment | null {
    const ids = new Set(invs.map((i) => i.id));
    const cust = new Set(customerIds);
    return data.payments.find((p) => !usedPayments.has(p) && cents(p.amount) === cents(line.amount) && daysApart(p.paid_at, line.txn_date) <= 10
      && ((p.invoice_id && ids.has(p.invoice_id)) || (p.customer_id && cust.has(p.customer_id)))) ?? null;
  }

  function take(inv: MInvoice, line: MLine, reason: string): MatchResult {
    remaining.set(inv.id, (remaining.get(inv.id) ?? 0) - cents(line.amount));
    return { status: "matched", reason, invoice_id: inv.id, customer_id: inv.customer_id };
  }

  function decide(line: MLine, cands: MInvoice[], customerIds: string[], via: string, allowPartial: boolean): MatchResult | null {
    const rec = alreadyRecorded(line, cands, customerIds);
    if (rec) { usedPayments.add(rec); return { status: "already_recorded", reason: `Payment already recorded (${via})`, invoice_id: rec.invoice_id, customer_id: rec.customer_id }; }
    const open = cands.filter(openFor);
    const exact = open.filter((i) => remaining.get(i.id) === cents(line.amount));
    if (exact.length === 1) return take(exact[0], line, `${via} + exact amount`);
    if (allowPartial && open.length === 1 && cents(line.amount) < (remaining.get(open[0].id) ?? 0)) return take(open[0], line, `${via} (part payment)`);
    if (cands.length && cands.every((i) => !OPEN.has(i.status) || (remaining.get(i.id) ?? 0) <= 0) && cands.some((i) => i.status === "paid")) {
      return { status: "already_recorded", reason: `Invoice already paid (${via})`, invoice_id: cands[0].id, customer_id: cands[0].customer_id };
    }
    return null;
  }

  function nameCustomers(desc: string): string[] {
    const ws = words(desc);
    const joined = desc.toLowerCase().replace(/[^a-z]/g, "");
    const has = (n: string) => n.length >= 3 && (ws.includes(n) || (n.length >= 5 && joined.includes(n)));
    const hits: string[] = [];
    for (const c of data.customers) {
      const last = (c.last_name ?? "").toLowerCase().replace(/[^a-z]/g, "");
      const first = (c.first_name ?? "").toLowerCase().replace(/[^a-z]/g, "");
      const pets = petsByCustomer.get(c.id) ?? [];
      const lastHit = has(last), firstHit = has(first), petHit = pets.some((p) => has(p.replace(/[^a-z]/g, "")));
      const uniquePetHit = pets.some((p) => petNameCount.get(p) === 1 && has(p.replace(/[^a-z]/g, "")));
      if ((lastHit && (firstHit || petHit)) || (firstHit && petHit) || uniquePetHit || (lastHit && last.length >= 6)) hits.push(c.id);
    }
    return hits;
  }

  return function match(line: MLine): MatchResult {
    if (line.source === "yoco") {
      const refs = extractRefs(line.description.replace(/(SK\d{5})(?=[a-z])/gi, "$1 "));
      const ids = [...new Set(refs.sks.map((s) => custBySk.get(s)?.id).filter(Boolean))] as string[];
      const customer_id = ids.length === 1 ? ids[0] : null;
      const manual = (reason: string): MatchResult => ({ status: "needs_manual", reason, invoice_id: null, customer_id });
      if (/(?:\btip(?:s)?\b|SK\d{5}tips?)/i.test(line.description)) return manual("Tip noted on terminal — review manually");
      if (!customer_id || refs.sks.length !== 1) return manual(ids.length ? "Multiple SK references — review manually" : "No recognised SK number on terminal");
      // A same-day card receipt is stronger evidence than an older unpaid invoice of the same amount.
      const recs = data.payments.filter((p) => !usedPayments.has(p) && p.customer_id === customer_id
        && ["card", "yoko"].includes(p.payment_method ?? "") && cents(p.amount) === cents(line.amount)
        && new Date(new Date(p.paid_at).getTime() + 2 * 3600000).toISOString().slice(0, 10) === line.txn_date);
      if (recs.length > 1) return manual("Multiple same-day card payments — review manually");
      if (recs.length === 1) {
        usedPayments.add(recs[0]);
        return { status: "already_recorded", reason: "Same-day card payment already recorded (SK reference + exact amount)", invoice_id: recs[0].invoice_id, customer_id };
      }
      const candidates = data.invoices.filter((i) => i.customer_id === customer_id && i.status !== "cancelled"
        && (openFor(i) || i.status === "draft") && cents(i.balance_due) === cents(line.amount));
      if (candidates.length === 1 && openFor(candidates[0])) return take(candidates[0], line, "Yoco SK reference + exact outstanding amount");
      if (candidates.some((i) => i.status === "draft")) return manual("Matching draft invoice — issue and review the invoice before recording");
      return manual(candidates.length > 1 ? "Multiple invoices with this amount — review manually" : "SK customer found; no exact outstanding invoice or same-day card payment");
    }
    if (MERCHANT.test(line.description)) return { status: "merchant_payout", reason: "Card machine / merchant payout", invoice_id: null, customer_id: null };
    const refs = extractRefs(line.description);

    const invByNum = refs.invoices.map((n) => byNumber.get(n)).filter(Boolean) as MInvoice[];
    if (invByNum.length) {
      const r = decide(line, invByNum, [...new Set(invByNum.map((i) => i.customer_id))], `invoice ${refs.invoices.join(", ")}`, invByNum.length === 1);
      if (r) return r;
    }
    for (const q of refs.quotes) {
      const est = estByNumber.get(q);
      if (!est) continue;
      const cands = data.invoices.filter((i) => (est.booking_id && i.booking_id === est.booking_id));
      const r = decide(line, cands, est.customer_id ? [est.customer_id] : [], `quote QU-${q}`, cands.length === 1);
      if (r) return r;
    }
    const skCust = refs.sks.map((s) => custBySk.get(s)).filter(Boolean) as MCustomer[];
    const custIds = skCust.length ? skCust.map((c) => c.id) : nameCustomers(line.description);
    if (custIds.length && custIds.length <= 3) {
      const cands = data.invoices.filter((i) => custIds.includes(i.customer_id));
      const r = decide(line, cands, custIds, skCust.length ? `customer SK${refs.sks[0]}` : "customer/pet name", false);
      if (r) return r;
    }
    return { status: "needs_manual", reason: invByNum.length || refs.quotes.length || custIds.length ? "Reference found but amount did not match exactly" : "No reference found", invoice_id: null, customer_id: custIds.length === 1 ? custIds[0] : null };
  };
}
