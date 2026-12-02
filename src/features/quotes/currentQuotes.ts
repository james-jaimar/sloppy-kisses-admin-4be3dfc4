interface QuoteIdentity {
  id: string;
  tenant_id: string;
  customer_id: string;
  booking_id: string | null;
  converted_invoice_id?: string | null;
  status: string;
  service_type: string | null;
  accommodation_type: string | null;
  start_at: string | null;
  end_at: string | null;
  pet_ids: string[] | null;
  total: number;
  created_at?: string | null;
  accepted_at?: string | null;
}

const sameTime = (a?: string | null, b?: string | null) => Boolean(a && b && Date.parse(a) === Date.parse(b));
const petsKey = (ids: string[] | null) => [...(ids ?? [])].sort().join(",");

/** Hide only redundant confirmation copies' predecessors in lists; preserve all records and direct links. */
export function currentQuotes<T extends QuoteIdentity>(rows: T[]): T[] {
  const confirmationCopies = rows.filter(q => (q.service_type === "hotel_dog" || q.service_type === "hotel_cat")
    && q.status === "accepted" && q.booking_id && q.converted_invoice_id
    && sameTime(q.created_at, q.accepted_at));
  return rows.filter(q => q.status !== "accepted" || q.converted_invoice_id || !q.booking_id
    || !confirmationCopies.some(copy => copy.id !== q.id && copy.tenant_id === q.tenant_id
      && copy.customer_id === q.customer_id && copy.booking_id === q.booking_id
      && copy.service_type === q.service_type && copy.accommodation_type === q.accommodation_type
      && sameTime(copy.start_at, q.start_at) && sameTime(copy.end_at, q.end_at)
      && Number(copy.total) === Number(q.total) && petsKey(copy.pet_ids) === petsKey(q.pet_ids)
      && Boolean(q.created_at && copy.created_at && Date.parse(copy.created_at) > Date.parse(q.created_at))));
}