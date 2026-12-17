import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { creditEntryAction, creditNoteInvoiceAllocation, invoiceCreditAdjustment, invoicePaymentAmount } from "./creditSync.ts";

Deno.test("credit used on an invoice settles that invoice in Xero", () => {
  assertEquals(creditEntryAction({ entry_type: "allocation", amount: -445, source_invoice_id: "inv" }), { kind: "invoice_credit" });
  assertEquals(invoiceCreditAdjustment([-445], []), { remove: [], post: 445 });
});

Deno.test("a payment in advance is received into the credit account", () => {
  assertEquals(creditEntryAction({ entry_type: "overpayment", amount: 3340, source_payment_id: "pay" }), { kind: "receive", amount: 3340 });
});

Deno.test("credit kept from a re-bill moves out of the credit note", () => {
  assertEquals(creditEntryAction({ entry_type: "credit_note_unapplied", amount: 445, source_credit_note_id: "cn" }),
    { kind: "credit_note_to_credit", amount: 445 });
});

Deno.test("a fully paid, re-billed invoice is not also settled by its credit note", () => {
  assertEquals(creditNoteInvoiceAllocation(445, 445), 0);
  assertEquals(creditNoteInvoiceAllocation(1000, 400), 600);
  assertEquals(creditNoteInvoiceAllocation(1000, 0), 1000);
});

Deno.test("manual adjustments are never posted", () => {
  assertEquals(creditEntryAction({ entry_type: "manual_adjustment", amount: 100 }).kind, "skip");
});

Deno.test("nothing is posted twice when credit is already in Xero", () => {
  assertEquals(invoiceCreditAdjustment([-445], [{ id: "a", xero_amount: 445 }]), { remove: [], post: 0 });
});

Deno.test("a second credit allocation posts only the extra", () => {
  assertEquals(invoiceCreditAdjustment([-300, -145.5], [{ id: "a", xero_amount: 300 }]), { remove: [], post: 145.5 });
});

Deno.test("fully returned credit removes the Xero payment", () => {
  assertEquals(invoiceCreditAdjustment([-445, 445], [{ id: "a", xero_amount: 445 }]), { remove: ["a"], post: 0 });
});

Deno.test("partly returned credit replaces the payment with the smaller amount", () => {
  assertEquals(invoiceCreditAdjustment([-445, 100], [{ id: "a", xero_amount: 445 }]), { remove: ["a"], post: 345 });
});

Deno.test("returned credit removes the newest payment first and keeps the rest", () => {
  assertEquals(
    invoiceCreditAdjustment([-300, -200, 200], [{ id: "new", xero_amount: 200 }, { id: "old", xero_amount: 300 }]),
    { remove: ["new"], post: 0 },
  );
});

Deno.test("an overpaid invoice posts only what the invoice owed", () => {
  assertEquals(invoicePaymentAmount(600, 155), 445);
  assertEquals(invoicePaymentAmount(445, 0), 445);
  assertEquals(invoicePaymentAmount(100, 150), 0);
});
