import { describe, expect, it } from "vitest";
import { broughtForward, invoiceRows, statementPeriod } from "./statement";

const now = new Date(2026, 11, 22);

describe("statement period", () => {
  it("covers the whole current month by default, including later-dated invoices", () => {
    expect(statementPeriod({}, now)).toEqual({ preset: "this_month", from: "2026-12-01", to: "2026-12-31" });
  });
  it("supports last month, last 90 days, all time and custom dates", () => {
    expect(statementPeriod({ period: "last_month" }, now)).toMatchObject({ from: "2026-11-01", to: "2026-11-30" });
    expect(statementPeriod({ period: "last_90" }, now)).toMatchObject({ from: "2026-09-23", to: "2026-12-31" });
    expect(statementPeriod({ period: "all" }, now).preset).toBe("all");
    expect(statementPeriod({ from: "2026-10-01", to: "2026-10-31" }, now)).toEqual({ preset: "custom", from: "2026-10-01", to: "2026-10-31" });
  });
});

describe("statement invoices", () => {
  const inv = (invoice_number: string, issue_date: string, status: string, total: number, balance_due: number) => ({ invoice_number, issue_date, status, total, balance_due });
  // Kerry Lamb SK01563, 22 Dec 2026: statement showed R790 while R10,500 was owing.
  const kerry = [
    inv("INV-67492", "2026-10-20", "issued", 3080, 3080),
    inv("INV-67758", "2026-10-28", "issued", 470, 470),
    inv("INV-68355", "2026-11-20", "issued", 3080, 3080),
    inv("INV-71026", "2026-12-22", "sent", 790, 790),
    inv("INV-70890", "2026-12-23", "issued", 3080, 3080),
  ];
  it("lists issued invoices, not only sent ones", () => {
    const rows = invoiceRows(kerry.filter(i => i.issue_date >= "2026-12-01"));
    expect(rows.map(r => r.ref)).toEqual(["INV-71026", "INV-70890"]);
    expect(rows.reduce((s, r) => s + (r.owing ?? 0), 0)).toBe(3870);
  });
  it("leaves out drafts and cancelled invoices and shows nothing owing on paid ones", () => {
    const rows = invoiceRows([inv("A", "2026-12-01", "draft", 100, 100), inv("B", "2026-12-01", "cancelled", 790, 0), inv("C", "2026-12-04", "paid", 671.5, 0)]);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ ref: "C", debit: 671.5, owing: 0 });
  });
  it("brings forward unpaid invoices dated before the period", () => {
    const earlier = broughtForward(kerry, "2026-12-01");
    expect(earlier.map(i => i.invoice_number)).toEqual(["INV-67492", "INV-67758", "INV-68355"]);
    expect(earlier.reduce((s, i) => s + i.balance_due, 0)).toBe(6630);
  });
});
