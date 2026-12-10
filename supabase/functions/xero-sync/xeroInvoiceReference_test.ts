import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { xeroInvoiceReference } from "./xeroInvoiceReference.ts";

Deno.test("invoice reference is the invoice number alone", () => {
  assertEquals(xeroInvoiceReference("INV-70269"), "INV-70269");
});

Deno.test("invoice reference keeps no service or customer suffix", () => {
  assertEquals(xeroInvoiceReference(" INV-70269 "), "INV-70269");
});
