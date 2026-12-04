export interface HandoffInvoice { id: string; invoice_number: string; status: string; balance_due: number | null }
export interface HandoffStay {
  status: string;
  review: { confirmed_at?: string | null; estimate?: { status?: string; accepted_at?: string | null } | null } | null;
  invoices: HandoffInvoice[];
}

export function issuedStayInvoices(invoices: HandoffInvoice[]) {
  return invoices.filter(i => !["draft", "cancelled"].includes(i.status));
}

export function readyToInvoice(stay: HandoffStay): boolean {
  const quote = stay.review?.estimate;
  return !["cancelled", "no_show", "completed", "checked_out"].includes(stay.status)
    && Boolean(quote && (quote.status === "accepted" || quote.accepted_at))
    && issuedStayInvoices(stay.invoices).length === 0;
}