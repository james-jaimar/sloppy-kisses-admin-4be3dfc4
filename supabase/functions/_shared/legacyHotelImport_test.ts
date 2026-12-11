import { assert, assertFalse } from "jsr:@std/assert@1";
import { isImportedXeroHotelInvoice } from "./legacyHotelImport.ts";

Deno.test("invoices imported from Xero are never re-pushed", () => {
  assert(isImportedXeroHotelInvoice({ xero_invoice_id: "x", invoice_items: [{ source_type: "legacy_xero_import" }] }));
  assert(isImportedXeroHotelInvoice({ xero_invoice_id: "x", invoice_items: [{ source_type: "legacy_xero_hotel" }] }));
});

Deno.test("app-created invoices still push to Xero", () => {
  assertFalse(isImportedXeroHotelInvoice({ xero_invoice_id: "x", invoice_items: [{ source_type: "booking" }] }));
  assertFalse(isImportedXeroHotelInvoice({ xero_invoice_id: null, invoice_items: [{ source_type: "legacy_xero_import" }] }));
});
