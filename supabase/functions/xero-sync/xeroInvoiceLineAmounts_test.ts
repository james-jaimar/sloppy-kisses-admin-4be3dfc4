import { assertEquals, assertThrows } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { xeroInvoiceLineAmounts } from "./xeroInvoiceLineAmounts.ts";

Deno.test("Xero receives R1541.25 after the R513.75 discount, without a discount rate", () => {
  const result = xeroInvoiceLineAmounts({ quantity: 1, line_total: 1541.25, vat_amount: 0 }, "Inclusive");
  assertEquals(result, { Quantity: 1, UnitAmount: 1541.25, LineAmount: 1541.25, TaxAmount: 0 });
  assertEquals("DiscountRate" in result, false);
});

Deno.test("inclusive lines retain saved VAT in the discounted amount", () => {
  assertEquals(xeroInvoiceLineAmounts({ quantity: 2, line_total: 150, vat_amount: 22.5 }, "Inclusive"),
    { Quantity: 2, UnitAmount: 86.25, LineAmount: 172.5, TaxAmount: 22.5 });
});

Deno.test("exclusive lines retain the net amount and saved VAT separately", () => {
  assertEquals(xeroInvoiceLineAmounts({ quantity: 2, line_total: 150, vat_amount: 22.5 }, "Exclusive"),
    { Quantity: 2, UnitAmount: 75, LineAmount: 150, TaxAmount: 22.5 });
});

Deno.test("repeating unit prices preserve the exact saved line amount", () => {
  assertEquals(xeroInvoiceLineAmounts({ quantity: "3", line_total: "100", vat_amount: "0" }, "Inclusive"),
    { Quantity: 3, UnitAmount: 33.3333, LineAmount: 100, TaxAmount: 0 });
});

Deno.test("fully discounted lines remain zero", () => {
  assertEquals(xeroInvoiceLineAmounts({ quantity: 1, line_total: 0, vat_amount: 0 }, "Inclusive").LineAmount, 0);
});

Deno.test("fixed Rand deduction lines retain their negative amount", () => {
  assertEquals(xeroInvoiceLineAmounts({ quantity: 1, line_total: -50, vat_amount: -7.5 }, "Inclusive"),
    { Quantity: 1, UnitAmount: -57.5, LineAmount: -57.5, TaxAmount: -7.5 });
});

Deno.test("NoTax exports the saved net amount without a tax override", () => {
  assertEquals(xeroInvoiceLineAmounts({ quantity: 1, line_total: 100, vat_amount: 0 }, "NoTax"),
    { Quantity: 1, UnitAmount: 100, LineAmount: 100 });
});

Deno.test("non-zero lines cannot silently lose their amount through zero quantity", () => {
  assertThrows(() => xeroInvoiceLineAmounts({ quantity: 0, line_total: 100, vat_amount: 0 }, "Inclusive"));
});