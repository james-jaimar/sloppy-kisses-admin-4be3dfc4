import { describe, expect, it } from "vitest";
import { summarizeDaycarePayments, type DaycareInvoice } from "./paymentStatus";

function invoice(patch: Partial<DaycareInvoice> = {}): DaycareInvoice {
  return {
    id: "one",
    customer_id: "family",
    invoice_number: "INV-1",
    status: "issued",
    balance_due: 1100,
    total: 1100,
    due_date: "2027-01-01",
    billing_period_start: "2027-01-01",
    ...patch,
  };
}

const today = "2026-12-21";
const only = (rows: DaycareInvoice[]) => summarizeDaycarePayments(rows, ["family"], today).family;

describe("daycare payment traffic lights", () => {
  it("shows an issued invoice before its due date as unpaid, not overdue", () => {
    expect(only([invoice()]).status).toBe("unpaid");
  });

  it("keeps an invoice due today amber and turns it red the next day", () => {
    expect(only([invoice({ due_date: today })]).status).toBe("unpaid");
    expect(only([invoice({ due_date: "2026-12-20" })]).status).toBe("overdue");
  });

  it("keeps an older overdue daycare balance red beside a newer paid invoice", () => {
    const status = only([
      invoice({ id: "old", invoice_number: "INV-OLD", due_date: "2026-12-01", billing_period_start: "2026-12-01" }),
      invoice({ id: "new", invoice_number: "INV-NEW", status: "paid", balance_due: 0 }),
    ]);
    expect(status.status).toBe("overdue");
    expect(status.invoiceNumber).toBe("INV-OLD");
    expect(status.balanceDue).toBe(1100);
  });

  it("sums multiple outstanding daycare invoices in cents", () => {
    const status = only([
      invoice({ id: "one", balance_due: 100.1 }),
      invoice({ id: "two", invoice_number: "INV-2", balance_due: 200.2 }),
    ]);
    expect(status.balanceDue).toBe(300.3);
    expect(status.invoiceCount).toBe(2);
  });

  it("shows a current or upcoming settled invoice as paid", () => {
    expect(only([invoice({ status: "paid", balance_due: 0 })]).status).toBe("paid");
  });

  it("identifies January coverage even when payment is recorded in December", () => {
    const status = only([invoice({ status: "paid", balance_due: 0, due_date: "2026-12-28" })]);
    expect(status.status).toBe("paid");
    expect(status.periodStart).toBe("2027-01-01");
    expect(status.periodStarts).toEqual(["2027-01-01"]);
  });

  it("retains every unpaid billing month when the balance covers several invoices", () => {
    const status = only([
      invoice({ id: "dec", billing_period_start: "2026-12-01", due_date: "2026-12-01" }),
      invoice({ id: "jan" }),
    ]);
    expect(status.periodStarts).toEqual(["2026-12-01", "2027-01-01"]);
    expect(status.balanceDue).toBe(2200);
    expect(status.status).toBe("overdue");
  });

  it("does not treat a draft or a zero-balance draft as paid", () => {
    expect(only([invoice({ status: "draft", balance_due: 0 })]).status).toBe("draft");
  });

  it("shows not invoiced when only an older paid invoice exists", () => {
    expect(only([invoice({ status: "paid", balance_due: 0, billing_period_start: "2026-11-01" })]).status).toBe("none");
  });

  it("ignores cancelled invoices and does not infer payment from missing rows", () => {
    expect(only([]).status).toBe("none");
    expect(only([invoice({ status: "cancelled" })]).status).toBe("none");
  });

  it("keeps a partial payment outstanding at the remaining balance", () => {
    const status = only([invoice({ status: "part_paid", balance_due: 250, total: 1100 })]);
    expect(status.status).toBe("unpaid");
    expect(status.balanceDue).toBe(250);
  });
});
