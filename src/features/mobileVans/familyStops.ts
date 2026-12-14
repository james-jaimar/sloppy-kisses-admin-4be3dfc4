import { mobileStopKey } from "@/features/reports/operationCounts";
import type { VanStop } from "./queries";

interface FamilyAppointment {
  id: string;
  start_at: string;
  customer_id: string | null;
  service_address_id: string | null;
  resource_id: string | null;
  booking_group_id?: string | null;
  address?: string | null;
}

export function mobileFamilyStopCount(stops: VanStop[]) {
  return familyStopRows(stops.map(stop => ({ ...stop, customer_id: stop.customer?.id ?? null,
    address: stop.service_address_text }))).filter(row => row.numberLabel).length;
}

/** Stable first-visit order, keeping every dog's appointment within its family stop. */
export function familyStopRows<T extends FamilyAppointment>(appointments: T[]) {
  const groups = new Map<string, T[]>();
  for (const appointment of [...appointments].sort((a, b) => a.start_at.localeCompare(b.start_at) || a.id.localeCompare(b.id))) {
    const key = mobileStopKey({ ...appointment, service_type: "grooming_mobile", end_at: null, pet_count: 0,
      service_address_id: appointment.service_address_id ?? (appointment.address?.trim() ? appointment.address.trim().toLowerCase() : null) });
    groups.set(key, [...(groups.get(key) ?? []), appointment]);
  }
  return [...groups.values()].flatMap((group, i) => group.map((appointment, j) => ({
    appointment, stopNumber: i + 1, numberLabel: j === 0 ? String(i + 1) : "",
  })));
}