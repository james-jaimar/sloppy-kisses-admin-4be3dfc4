import { describe, expect, it } from "vitest";
import { readyToInvoice, type HandoffStay } from "./invoiceHandoff";

const stay: HandoffStay = { status: "needs_info", review: { estimate: { status: "accepted" } }, invoices: [] };
describe("accepted hotel quote handoff", () => {
  it("flags accepted quotes without an issued invoice even with paperwork outstanding", () => {
    expect(readyToInvoice(stay)).toBe(true);
    expect(readyToInvoice({ ...stay, review: { estimate: { status: "sent" } } })).toBe(false);
  });
  it("drafts and cancelled invoices do not count as issued; paid and outstanding invoices do", () => {
    for (const status of ["draft", "cancelled", "issued", "part_paid", "paid"]) {
      expect(readyToInvoice({ ...stay, invoices: [{ id: "invoice", invoice_number: "INV-1", status, balance_due: 0 }] })).toBe(["draft", "cancelled"].includes(status));
    }
  });
  it("does not prompt invoicing for cancelled or completed stays", () => {
    for (const status of ["cancelled", "no_show", "completed", "checked_out"]) expect(readyToInvoice({ ...stay, status })).toBe(false);
  });
});