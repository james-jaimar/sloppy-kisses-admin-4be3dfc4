/** Saved templates use both legacy and canonical invoice field names. */
export function invoiceTemplateAliases(invoice: Record<string, unknown>) {
  return { ...invoice, number: invoice.invoice_number ?? invoice.number ?? "" };
}