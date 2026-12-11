import { addMonths, endOfMonth, endOfQuarter, format, startOfMonth, startOfQuarter } from "date-fns";

export type InvoiceRange = "this_month" | "last_month" | "this_quarter" | "last_quarter" | "all";
export const INVOICE_RANGES: { value: InvoiceRange; label: string }[] = [
  { value: "this_month", label: "This month" },
  { value: "last_month", label: "Last month" },
  { value: "this_quarter", label: "This quarter" },
  { value: "last_quarter", label: "Last quarter" },
  { value: "all", label: "All" },
];
const d = (x: Date) => format(x, "yyyy-MM-dd");

/** Date bounds (inclusive, yyyy-MM-dd) for a preset; null means no limit. */
export function invoiceRangeBounds(range: InvoiceRange, now = new Date()): { from: string; to: string } | null {
  switch (range) {
    case "this_month": return { from: d(startOfMonth(now)), to: d(endOfMonth(now)) };
    case "last_month": { const m = addMonths(now, -1); return { from: d(startOfMonth(m)), to: d(endOfMonth(m)) }; }
    case "this_quarter": return { from: d(startOfQuarter(now)), to: d(endOfQuarter(now)) };
    case "last_quarter": { const m = addMonths(startOfQuarter(now), -1); return { from: d(startOfQuarter(m)), to: d(endOfQuarter(m)) }; }
    default: return null;
  }
}
