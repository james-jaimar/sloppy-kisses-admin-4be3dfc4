// Xero auto bank reconciliation is off and staff mark invoices paid in
// Sloppy Kisses, so the Xero reference carries nothing beyond the invoice
// number: no service label and no customer account number.
export function xeroInvoiceReference(invoiceNumber: string): string {
  return String(invoiceNumber ?? "").trim();
}
