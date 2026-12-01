export interface HotelGroomWindowRequest {
  window_start: string | null;
  window_end: string | null;
}

export interface HotelGroomStayDates {
  startAt?: string | null;
  endAt?: string | null;
  startDate?: string | null;
  endDate?: string | null;
}

export interface HotelGroomWindow {
  start: string | null;
  end: string | null;
}

function datePart(value?: string | null) {
  return value ? value.slice(0, 10) : null;
}

/** The parent stay is authoritative, including for older checkout-only requests. */
export function resolveHotelGroomWindow(
  request: HotelGroomWindowRequest,
  stay: HotelGroomStayDates = {},
): HotelGroomWindow {
  return {
    start: datePart(stay.startDate) ?? datePart(stay.startAt) ?? datePart(request.window_start),
    end: datePart(stay.endDate) ?? datePart(stay.endAt) ?? datePart(request.window_end),
  };
}

export function isHotelGroomWithinWindow(start: string, window: HotelGroomWindow) {
  const day = datePart(start);
  return Boolean(
    day &&
      (!window.start || day >= window.start) &&
      (!window.end || day <= window.end),
  );
}

export function isHotelGroomCheckoutDay(start: string | null, checkoutDay: string | null) {
  return Boolean(start && checkoutDay && datePart(start) === checkoutDay);
}
