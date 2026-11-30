import { Link } from "react-router-dom";
import { format } from "date-fns";
import { CalendarClock } from "lucide-react";
import { fmtZar } from "../status";
import { useHeldRecurringInvoices } from "./useHeldRecurringInvoices";

/** Staff-only reminder for repeat-booking visits whose held draft invoice should now be issued. */
export function RecurringInvoiceReminders({ tenantId }: { tenantId: string | null }) {
  const q = useHeldRecurringInvoices(tenantId);
  if (q.isError) return <div className="sk-card p-4 text-sm text-destructive">Couldn't load upcoming repeat invoices. Refresh to try again.</div>;
  const due = q.data?.due ?? [];
  if (!due.length) return null;
  return (
    <div className="sk-card border-l-4 border-l-sk-orange p-4">
      <div className="flex items-center gap-2 font-semibold">
        <CalendarClock className="h-4 w-4 text-sk-orange" />
        Upcoming repeat invoicing · {due.length} visit{due.length === 1 ? "" : "s"} within {q.data!.leadDays} day{q.data!.leadDays === 1 ? "" : "s"}
      </div>
      <p className="mt-1 text-xs text-muted-foreground">Internal drafts — not sent to clients until you issue them.</p>
      <ul className="mt-3 max-h-56 divide-y divide-border overflow-y-auto">
        {due.map((r) => (
          <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm">
            <span>
              <span className="font-medium">{r.visit_date ? format(new Date(`${r.visit_date}T12:00:00`), "dd MMM yyyy") : "—"}</span>
              {" · "}{r.customer_name || "Customer"}{r.booking_number ? ` · ${r.booking_number}` : ""} · {r.invoice_number} · {fmtZar(Number(r.total ?? 0))}
            </span>
            <Link to={`/admin/invoices/${r.id}`} className="rounded-lg bg-sk-coral px-3 py-1.5 text-xs font-semibold text-white hover:bg-sk-coral-dark">Review &amp; issue invoice</Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
