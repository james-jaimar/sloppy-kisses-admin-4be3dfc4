/** Customer-facing visits; operational appointments remain separate. */
export interface VisitBooking {
  id: string;
  tenant_id?: string;
  customer_id?: string;
  booking_group_id?: string | null;
  service_type: string;
  service_address_id?: string | null;
  resource_id?: string | null;
  booking_number?: string;
  status?: string;
  start_at: string;
  end_at?: string | null;
  booking_pets?: { pet: { id?: string; name: string } | null }[];
}

export function saDay(iso: string): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Johannesburg", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(iso));
}

export function visitKey(b: VisitBooking): string {
  if (!b.service_type.startsWith("grooming") || !b.booking_group_id || b.status === "cancelled" || b.status === "no_show") return b.id;
  return [b.tenant_id, b.customer_id, b.booking_group_id, b.service_type, saDay(b.start_at), b.service_address_id,
    b.service_type === "grooming_mobile" ? b.resource_id : ""].join("|");
}

export function groomingVisits<T extends VisitBooking>(bookings: T[]): T[][] {
  const visits = new Map<string, T[]>();
  for (const b of bookings) {
    const key = visitKey(b);
    visits.set(key, [...(visits.get(key) ?? []), b]);
  }
  return [...visits.values()];
}

export function visitWindow(bookings: VisitBooking[]) {
  if (!bookings.length) return null;
  const start = Math.min(...bookings.map(b => new Date(b.start_at).getTime()));
  // Unknown finish is not invented from the first dog's duration.
  const end = bookings.every(b => b.end_at && Number.isFinite(new Date(b.end_at).getTime()))
    ? Math.max(...bookings.map(b => new Date(b.end_at ?? b.start_at).getTime())) : null;
  const pets = new Map<string, string>();
  for (const b of bookings) for (const bp of b.booking_pets ?? []) {
    if (bp.pet) pets.set(bp.pet.id ?? bp.pet.name, bp.pet.name);
  }
  return { start: new Date(start).toISOString(), end: end === null ? null : new Date(end).toISOString(), pets: [...pets.values()] };
}

export function visitSummary(bookings: VisitBooking[], options: { includeEstimatedFinish?: boolean } = {}): string {
  const window = visitWindow(bookings);
  if (!window) return "";
  const date = new Date(window.start).toLocaleDateString("en-ZA", { timeZone: "Africa/Johannesburg", day: "2-digit", month: "short", year: "numeric" });
  const clock = (iso: string) => new Date(iso).toLocaleTimeString("en-ZA", { timeZone: "Africa/Johannesburg", hour: "2-digit", minute: "2-digit", hour12: false });
  const arrival = bookings[0]?.service_type === "grooming_mobile" ? "Arrival" : "Drop-off";
  return `${date} · ${arrival} at ${clock(window.start)}${options.includeEstimatedFinish !== false && window.end ? ` · Estimated finish about ${saDay(window.end) !== saDay(window.start) ? new Date(window.end).toLocaleDateString("en-ZA", { timeZone: "Africa/Johannesburg", day: "2-digit", month: "short" }) + " " : ""}${clock(window.end)}` : ""}${window.pets.length ? ` · Pets: ${window.pets.join(", ")}` : ""}`;
}