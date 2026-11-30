import { describe, expect, it } from "vitest";
import { dueHeldInvoices, type HeldInvoice } from "./recurringReminders";
const row = (id: string, visit_date: string | null): HeldInvoice => ({ id, invoice_number: id, total: 100, customer_name: "A", visit_date, booking_number: null, service_type: null });
describe("repeat invoice reminders", () => {
  const now = new Date("2026-12-01T10:00:00+02:00");
  it("reminds for visits within the lead days, including overdue ones, soonest first", () => {
    const out = dueHeldInvoices([row("c", "2026-12-04"), row("b", "2026-11-30"), row("late", "2026-12-05")], 3, now);
    expect(out.map((r) => r.id)).toEqual(["b", "c"]);
  });
  it("with zero lead days only today's and earlier visits are due", () => {
    expect(dueHeldInvoices([row("t", "2026-12-01"), row("n", "2026-12-02")], 0, now).map((r) => r.id)).toEqual(["t"]);
  });
});
