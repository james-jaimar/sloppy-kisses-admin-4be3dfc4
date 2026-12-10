import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { invoiceTemplateAliases } from "./invoice-template-context.ts";
Deno.test("invoice.number resolves to the saved invoice number", () => {
  assertEquals(invoiceTemplateAliases({ invoice_number: "INV-70560" }).number, "INV-70560");
});
Deno.test("canonical invoice number wins over a stale alias", () => {
  assertEquals(invoiceTemplateAliases({ invoice_number: "INV-70560", number: "wrong" }).number, "INV-70560");
});