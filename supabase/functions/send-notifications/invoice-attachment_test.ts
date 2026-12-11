import { assertEquals, assertRejects } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { catchupInvoiceIsUnpaid, invoicePdfAttachment, needsInvoiceAttachment } from "./invoice-attachment.ts";

Deno.test("issued invoices require their PDF, including scheduled grooming releases", () => {
  assertEquals(needsInvoiceAttachment("invoice_issued", false), true);
});
Deno.test("invoice reminders require their PDF", () => {
  assertEquals(needsInvoiceAttachment("invoice_reminder", false), true);
});
Deno.test("paid invoices and POS receipts retain their PDF", () => {
  assertEquals(needsInvoiceAttachment("invoice_paid", false), true);
  assertEquals(needsInvoiceAttachment("manual_message", true), true);
  assertEquals(needsInvoiceAttachment("booking_created", false), false);
});
Deno.test("catch-up excludes paid or zero-balance invoices", () => {
  assertEquals(catchupInvoiceIsUnpaid({ status: "paid", balance_due: 445 }), false);
  assertEquals(catchupInvoiceIsUnpaid({ status: "issued", balance_due: 0 }), false);
});
Deno.test("catch-up includes unpaid and partially paid invoices but excludes cancelled and draft", () => {
  assertEquals(catchupInvoiceIsUnpaid({ status: "issued", balance_due: "445.00" }), true);
  assertEquals(catchupInvoiceIsUnpaid({ status: "part_paid", balance_due: "8760.00" }), true);
  assertEquals(catchupInvoiceIsUnpaid({ status: "cancelled", balance_due: 445 }), false);
  assertEquals(catchupInvoiceIsUnpaid({ status: "draft", balance_due: 445 }), false);
});
Deno.test("PDF errors stop the email instead of sending without an attachment", async () => {
  const invoice = { id: "invoice-id", invoice_number: "INV-70534" };
  await assertRejects(() => invoicePdfAttachment("https://example.test", "test-key", invoice,
    async () => new Response("generation unavailable", { status: 503 })), Error, "503");
  await assertRejects(() => invoicePdfAttachment("https://example.test", "test-key", invoice,
    async () => new Response("")), Error, "invalid or empty PDF");
  const result = await invoicePdfAttachment("https://example.test", "test-key", invoice,
    async () => new Response("%PDF-1.4\nexample"));
  assertEquals(result.filename, "INV-70534.pdf");
  assertEquals(result.contentType, "application/pdf");
  assertEquals(result.content.length, 16);
});