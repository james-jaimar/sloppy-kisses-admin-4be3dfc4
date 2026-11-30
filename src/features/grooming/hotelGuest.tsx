import { Hotel, Undo2 } from "lucide-react";
import type { BookingStatus } from "@/features/bookings/queries";

export function groomingHandoff(status: BookingStatus, parentBookingId: string | null, inDaycare: boolean) {
  if (status !== "ready") return null;
  return parentBookingId ? "hotel" : inDaycare ? "daycare" : "collection";
}

export function HotelGuestChip({ parentBookingId, status, iconOnly = false }: {
  parentBookingId: string | null;
  status: BookingStatus;
  iconOnly?: boolean;
}) {
  if (!parentBookingId) return null;
  const ready = groomingHandoff(status, parentBookingId, false) === "hotel";
  const label = ready ? "Return to hotel" : "Hotel guest";
  return (
    <span
      aria-label={label}
      title={`${label} — linked to a hotel stay. Check the hotel booking for the combined bill.`}
      className="inline-flex max-w-full shrink-0 items-center gap-1 rounded bg-sk-orange-soft px-1.5 py-0.5 text-[10px] font-semibold text-sk-orange"
    >
      {ready ? <Undo2 className="h-3 w-3 shrink-0" /> : <Hotel className="h-3 w-3 shrink-0" />}
      {!iconOnly && <span>{label}</span>}
    </span>
  );
}