// Pure rules for mirroring the customer credit ledger into Xero through one
// "customer credit" account. Each ledger entry maps to one Xero document, so
// the account's balance in Xero equals the credit customers hold here.

export type CreditEntry = {
  entry_type: string;
  amount: number;
  source_payment_id?: string | null;
  source_invoice_id?: string | null;
  source_credit_note_id?: string | null;
};

export type CreditEntryAction =
  /** Money received and held as credit: receive money into the bank, coded to the credit account. */
  | { kind: "receive"; amount: number }
  /** Credit kept from a credit note: move the note's unused credit into the credit account. */
  | { kind: "credit_note_to_credit"; amount: number }
  /** Credit used on (or returned from) an invoice: settle the invoice from the credit account. */
  | { kind: "invoice_credit" }
  | { kind: "skip"; reason: string };

const cents = (n: number) => Math.round(Number(n ?? 0) * 100);
const rands = (c: number) => c / 100;

export function creditEntryAction(e: CreditEntry): CreditEntryAction {
  const amount = rands(cents(e.amount));
  if (e.entry_type === "allocation") {
    return e.source_invoice_id ? { kind: "invoice_credit" } : { kind: "skip", reason: "Credit entry is not linked to an invoice" };
  }
  if (e.entry_type === "overpayment") {
    if (!e.source_payment_id) return { kind: "skip", reason: "Credit entry is not linked to a payment" };
    if (amount <= 0) return { kind: "skip", reason: "Nothing to send" };
    return { kind: "receive", amount };
  }
  if (e.entry_type === "credit_note_unapplied") {
    if (!e.source_credit_note_id) return { kind: "skip", reason: "Credit entry is not linked to a credit note" };
    if (amount <= 0) return { kind: "skip", reason: "Nothing to send" };
    return { kind: "credit_note_to_credit", amount };
  }
  if (e.entry_type === "manual_adjustment") {
    return { kind: "skip", reason: "Manual credit adjustment has no matching Xero document — record it in Xero by journal" };
  }
  return { kind: "skip", reason: `Credit entry type ${e.entry_type} is not sent to Xero` };
}

export type PushedCredit = { id: string; xero_amount: number };

/**
 * Bring the credit-account payments on one invoice in line with the credit
 * currently applied to it. `pushed` must be newest first: the newest payments
 * are removed first when credit has been returned.
 */
export function invoiceCreditAdjustment(ledgerAmounts: number[], pushed: PushedCredit[]): { remove: string[]; post: number } {
  // Allocations are negative, returned credit is positive.
  const desired = Math.max(0, -ledgerAmounts.reduce((s, a) => s + cents(a), 0));
  let inXero = pushed.reduce((s, p) => s + cents(p.xero_amount), 0);
  const remove: string[] = [];
  for (const p of pushed) {
    if (inXero <= desired) break;
    remove.push(p.id);
    inXero -= cents(p.xero_amount);
  }
  return { remove, post: rands(Math.max(0, desired - inXero)) };
}

/** A payment larger than its invoice owes posts only the invoice part; the rest is a credit entry. */
export function invoicePaymentAmount(paymentAmount: number, keptAsCredit: number): number {
  return rands(Math.max(0, cents(paymentAmount) - Math.max(0, cents(keptAsCredit))));
}

/** A credit note settles its invoice only for what was not kept as customer credit. */
export function creditNoteInvoiceAllocation(creditNoteTotal: number, keptAsCredit: number): number {
  return rands(Math.max(0, cents(creditNoteTotal) - Math.max(0, cents(keptAsCredit))));
}
