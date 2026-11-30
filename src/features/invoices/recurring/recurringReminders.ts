/** Pure rules for internal repeat-booking invoice reminders. */
export type HeldInvoice = { id: string; invoice_number: string; total: number | null; customer_name: string; visit_date: string | null; booking_number: string | null; service_type: string | null };

/** Johannesburg-local yyyy-mm-dd for a timestamp. */
export function localDay(iso: string | Date): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Johannesburg", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(iso));
}

function addDays(day: string, n: number) {
  const d = new Date(`${day}T00:00:00Z`); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10);
}

/** Held drafts are due for review once their visit is within `leadDays` (or already past). Sorted soonest first. */
export function dueHeldInvoices(rows: HeldInvoice[], leadDays: number, now: Date = new Date()): HeldInvoice[] {
  const cutoff = addDays(localDay(now), Math.max(0, leadDays));
  return rows.filter((r) => r.visit_date && r.visit_date <= cutoff).sort((a, b) => (a.visit_date! < b.visit_date! ? -1 : 1));
}
