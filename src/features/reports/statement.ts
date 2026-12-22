import { addMonths, endOfMonth, format, startOfMonth, subDays } from "date-fns";
import { invoiceState } from "@/features/shared/payments/invoiceSummary";

export type StatementPreset = "this_month" | "last_month" | "last_90" | "all" | "custom";
export const STATEMENT_PRESETS: { value: Exclude<StatementPreset, "custom">; label: string }[] = [
  { value: "this_month", label: "This month" },
  { value: "last_month", label: "Last month" },
  { value: "last_90", label: "Last 90 days" },
  { value: "all", label: "All time" },
];
export const ALL_FROM = "2000-01-01";
export const ALL_TO = "2999-12-31";
const d = (x: Date) => format(x, "yyyy-MM-dd");
const isDate = (v: string | null): v is string => Boolean(v && /^\d{4}-\d{2}-\d{2}$/.test(v));

/** The statement covers the whole current month by default, so invoices dated later this month are included. */
export function statementPeriod(params: { period?: string | null; from?: string | null; to?: string | null }, now = new Date()): { preset: StatementPreset; from: string; to: string } {
  if (isDate(params.from ?? null) || isDate(params.to ?? null)) {
    return { preset: "custom", from: isDate(params.from ?? null) ? params.from! : ALL_FROM, to: isDate(params.to ?? null) ? params.to! : d(endOfMonth(now)) };
  }
  switch (params.period) {
    case "last_month": { const m = addMonths(now, -1); return { preset: "last_month", from: d(startOfMonth(m)), to: d(endOfMonth(m)) }; }
    case "last_90": return { preset: "last_90", from: d(subDays(now, 90)), to: d(endOfMonth(now)) };
    case "all": return { preset: "all", from: ALL_FROM, to: ALL_TO };
    default: return { preset: "this_month", from: d(startOfMonth(now)), to: d(endOfMonth(now)) };
  }
}

export interface StatementRow { date: string; kind: string; ref: string; debit: number; credit: number; owing?: number; }
interface InvoiceLike { invoice_number: string | null; issue_date: string | null; total: number | string; balance_due: number | string | null; status: string; }

/** Every invoice the customer has been charged: anything that is not a draft, cancelled or expired. */
export function isChargedInvoice(inv: Pick<InvoiceLike, "status">) {
  return !["draft", "cancelled", "void", "expired"].includes(inv.status);
}

export function invoiceRows(invoices: InvoiceLike[]): StatementRow[] {
  return invoices.filter(isChargedInvoice).map(i => {
    const owing = invoiceState({ status: i.status, balance_due: Number(i.balance_due) }) === "outstanding" ? Number(i.balance_due) : 0;
    return { date: i.issue_date ?? "", kind: "Invoice", ref: i.invoice_number ?? "Invoice", debit: Number(i.total), credit: 0, owing };
  });
}

/** Unpaid invoices dated before the period starts, so old debt is never hidden by the date range. */
export function broughtForward<T extends InvoiceLike>(openInvoices: T[], from: string): T[] {
  return openInvoices.filter(i => (i.issue_date ?? "") < from).sort((a, b) => (a.issue_date ?? "").localeCompare(b.issue_date ?? ""));
}
