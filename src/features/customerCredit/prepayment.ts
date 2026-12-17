/** Today's date (yyyy-mm-dd) where the business operates. */
export function todayInJohannesburg(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Johannesburg" }).format(now);
}

/** Why a payment in advance cannot be recorded, or null when it can. Mirrors the database checks. */
export function prepaymentError(input: {
  amount: string; method: string; date: string; today: string; activeMethods: string[];
}): string | null {
  const amount = Number(input.amount);
  if (!input.amount.trim() || !Number.isFinite(amount) || amount <= 0) return "Enter the amount received";
  if (!/^\d+(\.\d{1,2})?$/.test(input.amount.trim())) return "Use at most two decimal places";
  if (amount > 1_000_000) return "That amount is too large";
  if (!input.activeMethods.includes(input.method)) return "Choose a payment method";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.date)) return "Choose the date the payment was received";
  if (input.date > input.today) return "The payment date cannot be in the future";
  return null;
}

/** How a credit history row should be described to staff. */
export function creditEntryLabel(entry: { entry_type: string; amount: number; auto_applied?: boolean | null }): string {
  switch (entry.entry_type) {
    case "overpayment": return "Payment kept as credit";
    case "manual_adjustment": return "Manual adjustment";
    case "credit_note_unapplied": return "Unapplied credit note";
    case "refund_out": return "Refunded out";
    case "allocation":
      if (entry.amount > 0) return "Returned from invoice";
      return entry.auto_applied ? "Used on invoice automatically" : "Applied to invoice";
    default: return entry.entry_type;
  }
}
