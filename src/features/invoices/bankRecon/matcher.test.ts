import { describe, it, expect } from "vitest";
import { createMatcher, extractRefs, type MatchData } from "./matcher";
import { parseStatementLines } from "./statementParser";

const base = (): MatchData => ({
  invoices: [
    { id: "i1", invoice_number: "INV-70534", customer_id: "c1", booking_id: "b1", total: 445, balance_due: 445, status: "issued" },
    { id: "i2", invoice_number: "INV-67987", customer_id: "c2", booking_id: "b2", total: 12460, balance_due: 0, status: "paid" },
    { id: "i3", invoice_number: "INV-70600", customer_id: "c3", booking_id: "b3", total: 2100, balance_due: 2100, status: "sent" },
    { id: "i4", invoice_number: "INV-70601", customer_id: "c4", booking_id: "b4", total: 2100, balance_due: 2100, status: "sent" },
  ],
  estimates: [{ estimate_number: "QU-4799", booking_id: "b3", customer_id: "c3" }],
  customers: [
    { id: "c1", first_name: "Lee-Ann", last_name: "Brummer", customer_number: "SK01257" },
    { id: "c3", first_name: "Casey", last_name: "Bekker", customer_number: "SK02759" },
    { id: "c4", first_name: "Dale", last_name: "De Klerk", customer_number: "SK00010" },
  ],
  pets: [{ customer_id: "c4", name: "Django" }],
  payments: [{ invoice_id: "i2", customer_id: "c2", amount: 12460, paid_at: "2026-11-02T10:00:00Z" }],
});
const line = (description: string, amount: number) => ({ id: description, txn_date: "2026-11-03", description, amount });

describe("bank statement matching", () => {
  it("matches an exact invoice number and amount", () => {
    expect(createMatcher(base())(line("FNB App Payment From Inv-70534", 445))).toMatchObject({ status: "matched", invoice_id: "i1" });
  });
  it("flags an already paid invoice as already recorded instead of paying it twice", () => {
    expect(createMatcher(base())(line("FNB App Payment From Inv-67987", 12460)).status).toBe("already_recorded");
  });
  it("matches a quote reference through its booking invoice", () => {
    expect(createMatcher(base())(line("FNB App Payment From Qu4799 Casey Bekker", 2100))).toMatchObject({ status: "matched", invoice_id: "i3" });
  });
  it("matches a customer number with exact amount", () => {
    expect(createMatcher(base())(line("Payshap Credit Sk02759", 2100))).toMatchObject({ status: "matched", invoice_id: "i3" });
  });
  it("matches a unique dog name with exact amount", () => {
    expect(createMatcher(base())(line("Magtape Credit Django", 2100))).toMatchObject({ status: "matched", invoice_id: "i4" });
  });
  it("sends a name match with the wrong amount to manual review", () => {
    expect(createMatcher(base())(line("Magtape Credit Django", 999)).status).toBe("needs_manual");
  });
  it("never matches on amount alone", () => {
    expect(createMatcher(base())(line("FNB OB Pmt Someone Unknown", 2100)).status).toBe("needs_manual");
  });
  it("does not match the same invoice twice in one statement", () => {
    const m = createMatcher(base());
    expect(m(line("Inv 70534", 445)).status).toBe("matched");
    expect(m(line("Inv 70534 again", 445)).status).not.toBe("matched");
  });
  it("separates card machine payouts", () => {
    expect(createMatcher(base())(line("Payshap Credit Yoco M7X0H A32919", 11095.54)).status).toBe("merchant_payout");
  });
  it("does not read quote or SK digits as invoice numbers", () => {
    expect(extractRefs("Qu-4669 Sk01387 67923-Mobile")).toEqual({ invoices: ["67923"], quotes: ["4669"], sks: ["1387"] });
  });
});

describe("FNB statement parsing", () => {
  it("keeps credits only and dates them in the statement year", () => {
    const rows = parseStatementLines([
      "631 62781711380 2026/11/30 PLATINUM BUSINESS ACCOUNT",
      "02 Nov Magtape Credit Inv-67509 2,100.00Cr 456,215.33",
      "02 Nov Magtape Debit Afrihost A16547520 Q6X2Vvc 1,578.00 458,763.13 12.00",
    ]);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ txn_date: "2026-11-02", description: "Magtape Credit Inv-67509", amount: 2100 });
  });
});

describe("Yoco SK matching", () => {
  const card = (description = "Yoco receipt 1 · SK01257", amount = 445) => ({ ...line(description, amount), source: "yoco" });
  it("matches the exact open invoice, not the merchant payout classifier", () => {
    expect(createMatcher(base())(card())).toMatchObject({ status: "matched", invoice_id: "i1" });
  });
  it("prefers a same-day recorded card payment over an older open invoice", () => {
    const data = base();
    data.payments.push({ invoice_id: "paid-today", customer_id: "c1", amount: 445, paid_at: "2026-11-03T00:00:00Z", payment_method: "card" });
    expect(createMatcher(data)(card())).toMatchObject({ status: "already_recorded", invoice_id: "paid-today" });
  });
  it("does not use older paid invoices as evidence for today's terminal payment", () => {
    const data = base();
    data.invoices[0] = { ...data.invoices[0], balance_due: 0, status: "paid" };
    data.payments.push({ invoice_id: "i1", customer_id: "c1", amount: 445, paid_at: "2026-10-03T00:00:00Z", payment_method: "yoko" });
    expect(createMatcher(data)(card()).status).toBe("needs_manual");
  });
  it("leaves draft invoices for review rather than issuing them or recording a payment", () => {
    const data = base(); data.invoices[0].status = "draft";
    expect(createMatcher(data)(card())).toMatchObject({ status: "needs_manual", reason: expect.stringContaining("draft") });
  });
  it("does not guess between identical open invoices or multiple SK customers", () => {
    const data = base(); data.invoices.push({ ...data.invoices[0], id: "duplicate" });
    expect(createMatcher(data)(card()).status).toBe("needs_manual");
    expect(createMatcher(base())(card("Yoco SK01257 SK02759")).status).toBe("needs_manual");
  });
  it("keeps tips, missing references and inexact amounts manual", () => {
    expect(createMatcher(base())(card("Yoco SK01257tip")).reason).toContain("Tip");
    expect(createMatcher(base())(card("Yoco walk in")).status).toBe("needs_manual");
    expect(createMatcher(base())(card(undefined, 444)).status).toBe("needs_manual");
  });
  it("uses each payment only once and respects Johannesburg transaction dates", () => {
    const data = base(); data.invoices[0].status = "paid"; data.invoices[0].balance_due = 0;
    data.payments.push({ invoice_id: "i1", customer_id: "c1", amount: 445, paid_at: "2026-11-02T22:30:00Z", payment_method: "yoko" });
    const match = createMatcher(data);
    expect(match(card()).status).toBe("already_recorded");
    expect(match(card()).status).toBe("needs_manual");
  });
});
