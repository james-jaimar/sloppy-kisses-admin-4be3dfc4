import { groomingVisits, visitSummary, type VisitBooking } from "./grooming-visits.ts";

export const VISIT_SELECT = "id, tenant_id, customer_id, booking_group_id, service_type, service_address_id, resource_id, booking_number, status, start_at, end_at, booking_pets(pet:pets(id, name))";

/** Caller must already be authorised to read the invoice. Scope all evidence to it. */
export async function invoiceGroomingVisits(client: any, invoice: { id: string; tenant_id: string; customer_id: string; booking_id?: string | null }) {
  const { data: lines, error: lineError } = await client.from("invoice_items").select("booking_id").eq("invoice_id", invoice.id);
  if (lineError) throw lineError;
  const ids = [...new Set([invoice.booking_id, ...(lines ?? []).map((l: any) => l.booking_id)].filter(Boolean))];
  let query = client.from("bookings").select(VISIT_SELECT).eq("tenant_id", invoice.tenant_id).eq("customer_id", invoice.customer_id);
  query = ids.length ? query.or(`invoice_id.eq.${invoice.id},id.in.(${ids.join(",")})`) : query.eq("invoice_id", invoice.id);
  const { data, error } = await query.order("start_at");
  if (error) throw error;
  return groomingVisits((data ?? []).filter((b: VisitBooking) => b.service_type.startsWith("grooming") && !["cancelled", "no_show"].includes(b.status ?? "")))
    .map((rows: VisitBooking[]) => ({ summary: visitSummary(rows), mobile: rows.some((r) => r.service_type === "grooming_mobile") }));
}