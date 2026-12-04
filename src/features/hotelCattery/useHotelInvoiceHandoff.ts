import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useCurrentUser } from "@/lib/tenant/TenantContext";
import { fetchBookingInvoices } from "@/features/shared/payments/deskInvoiceQueries";
import { HOTEL_REVIEW_STATUSES } from "./reviewQueue";

export function useHotelInvoiceHandoff(tenantId: string | null | undefined) {
  const { hasPermission, profile } = useCurrentUser();
  const canReadInvoices = profile?.user_type === "platform" || hasPermission("invoices.view");
  return useQuery({
    queryKey: ["hotel_pipeline", tenantId, canReadInvoices], enabled: Boolean(tenantId), refetchInterval: 30_000,
    queryFn: async () => {
      if (!tenantId) return [];
      const rows = [];
      for (let from = 0; ; from += 500) {
        const { data, error } = await supabase.from("bookings")
          .select("id, booking_number, start_at, end_at, status, created_at, customer:customers(full_name), booking_pets(pet:pets(name)), review:hotel_booking_reviews(checklist, approved_at, confirmed_at, payment_percent_override, estimate:estimates(estimate_number, total, status, accepted_at, sent_at))")
          .eq("tenant_id", tenantId).in("service_type", ["hotel_dog", "hotel_cat"])
          .in("status", [...HOTEL_REVIEW_STATUSES, "confirmed"]).order("created_at", { ascending: false }).range(from, from + 499);
        if (error) throw error;
        rows.push(...(data ?? []));
        if ((data?.length ?? 0) < 500) break;
      }
      const invoiceMaps = [];
      if (canReadInvoices) for (let from = 0; from < rows.length; from += 100) {
        invoiceMaps.push(await fetchBookingInvoices(tenantId, rows.slice(from, from + 100).map(b => b.id)));
      }
      const invoices = Object.assign({}, ...invoiceMaps);
      return rows.map(b => ({ ...b, review: Array.isArray(b.review) ? b.review[0] ?? null : b.review,
        invoices: invoices[b.id] ?? [], billingVisible: canReadInvoices }));
    },
  });
}