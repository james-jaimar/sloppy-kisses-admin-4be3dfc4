export interface SplitInvoice {
  id: string;
  invoice_number: string | null;
  balance_due: number;
}

export interface SplitAllocation {
  invoice_id: string;
  amount: number;
}

const cents = (value: number) => Math.round(Number(value) * 100);
const rands = (value: number) => value / 100;

/** Allocate a bank payment to the supplied (oldest-first) invoices without overpaying any of them. */
export function allocateOldestFirst(invoices: SplitInvoice[], bankAmount: number): Record<string, number> {
  let remaining = cents(bankAmount);
  const result: Record<string, number> = {};
  for (const invoice of invoices) {
    if (remaining <= 0) break;
    const amount = Math.min(remaining, Math.max(0, cents(invoice.balance_due)));
    if (amount > 0) {
      result[invoice.id] = rands(amount);
      remaining -= amount;
    }
  }
  return result;
}

/** Client-side feedback only; the database repeats every check before recording the payment. */
export function splitAllocationError(
  invoices: SplitInvoice[],
  allocations: SplitAllocation[],
  bankAmount: number,
): string | null {
  const positive = allocations.filter((allocation) => cents(allocation.amount) > 0);
  if (!positive.length) return "Choose at least one invoice allocation";
  const ids = new Set<string>();
  let total = 0;
  for (const allocation of positive) {
    if (ids.has(allocation.invoice_id)) return "An invoice can only be allocated once";
    ids.add(allocation.invoice_id);
    const invoice = invoices.find((candidate) => candidate.id === allocation.invoice_id);
    if (!invoice) return "Every invoice must belong to the selected customer";
    if (cents(allocation.amount) > cents(invoice.balance_due)) {
      return `Allocation exceeds the balance on ${invoice.invoice_number ?? "an invoice"}`;
    }
    total += cents(allocation.amount);
  }
  if (total !== cents(bankAmount)) {
    const difference = cents(bankAmount) - total;
    return difference > 0
      ? `Allocate the full bank payment: ${rands(difference).toFixed(2)} remains`
      : `Allocations exceed the bank payment by ${rands(-difference).toFixed(2)}`;
  }
  return null;
}
