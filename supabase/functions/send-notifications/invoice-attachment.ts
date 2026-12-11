export function needsInvoiceAttachment(eventType: string, paidReceipt: boolean): boolean {
  return paidReceipt || ["invoice_issued", "invoice_reminder", "invoice_paid"].includes(eventType);
}

export function catchupInvoiceIsUnpaid(invoice: { status: string; balance_due: unknown } | null): boolean {
  return invoice !== null && ["issued", "sent", "part_paid", "overdue"].includes(invoice.status)
    && Number(invoice.balance_due) > 0;
}

export async function invoicePdfAttachment(
  url: string, serviceKey: string, invoice: { id: string; invoice_number: string },
  request: typeof fetch = fetch,
) {
  const response = await request(`${url}/functions/v1/generate-invoice-pdf`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${serviceKey}`, apikey: serviceKey },
    body: JSON.stringify({ invoice_id: invoice.id }),
  });
  if (!response.ok) throw new Error(`Invoice PDF failed (${response.status}): ${await response.text()}`);
  const content = new Uint8Array(await response.arrayBuffer());
  if (new TextDecoder().decode(content.slice(0, 5)) !== "%PDF-") {
    throw new Error("Invoice PDF generation returned an invalid or empty PDF; email not sent");
  }
  return { filename: `${invoice.invoice_number}.pdf`, content, contentType: "application/pdf", encoding: "binary" as const };
}