import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase/client";
import { dueHeldInvoices, localDay, type HeldInvoice } from "./recurringReminders";

/** Internal repeat-booking drafts awaiting staff issue, filtered to the configured reminder window. */
export function useHeldRecurringInvoices(tenantId: string | null, enabled = true) {
  return useQuery({
    queryKey: ["invoices", "recurring-held", tenantId],
    enabled: Boolean(tenantId) && enabled,
    staleTime: 30_000,
    refetchOnWindowFocus: true,
    queryFn: async () => {
      const sb = supabase as any;
      const [inv, settings] = await Promise.all([
        sb.from("invoices")
          .select("id, invoice_number, total, customers(first_name, last_name), bookings!bookings_invoice_id_fkey(booking_number, start_at, service_type, status)")
          .eq("tenant_id", tenantId).eq("status", "draft").eq("recurring_hold", true).limit(500),
        sb.from("invoicing_settings").select("recurring_invoice_reminder_days").eq("tenant_id", tenantId).maybeSingle(),
      ]);
      if (inv.error) throw inv.error;
      if (settings.error) throw settings.error;
      const rows: HeldInvoice[] = (inv.data ?? []).map((i: any) => {
        const bks = (i.bookings ?? []).filter((b: any) => !["cancelled", "no_show"].includes(b.status)).sort((a: any, b: any) => (a.start_at < b.start_at ? -1 : 1));
        const b = bks[0];
        return { id: i.id, invoice_number: i.invoice_number, total: i.total, customer_name: [i.customers?.first_name, i.customers?.last_name].filter(Boolean).join(" "), visit_date: b?.start_at ? localDay(b.start_at) : null, booking_number: b?.booking_number ?? null, service_type: b?.service_type ?? null };
      });
      const leadDays = Number(settings.data?.recurring_invoice_reminder_days ?? 3);
      return { leadDays, due: dueHeldInvoices(rows, leadDays), heldTotal: rows.length };
    },
  });
}
