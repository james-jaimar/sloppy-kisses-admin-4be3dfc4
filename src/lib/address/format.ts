export interface AddressLike {
  address_line_1?: string | null;
  address_line_2?: string | null;
  suburb?: string | null;
  city?: string | null;
  province?: string | null;
  postcode?: string | null;
  formatted_address?: string | null;
  access_notes?: string | null;
  gate_code?: string | null;
}

/** The street address Google knows about (never includes the unit line). */
export function streetLine(a: AddressLike): string {
  return (
    (a.formatted_address || "").trim() ||
    [a.address_line_1, a.suburb, a.city, a.province, a.postcode].filter(Boolean).join(", ")
  );
}

/** The customer's own unit / complex detail, e.g. "7 Bryanston Villa". */
export function unitLine(a: AddressLike): string {
  return (a.address_line_2 || "").trim();
}

/** Access notes plus gate code, as one muted helper line. */
export function accessLine(a: AddressLike): string {
  return [
    (a.access_notes || "").trim(),
    (a.gate_code || "").trim() ? `Gate code: ${(a.gate_code || "").trim()}` : "",
  ]
    .filter(Boolean)
    .join(" · ");
}

/** unit / street / notes, in the order every surface should render them. */
export function addressLines(a: AddressLike): { unit: string; street: string; access: string } {
  return { unit: unitLine(a), street: streetLine(a), access: accessLine(a) };
}

/** Single-line form for compact places (lists, tooltips, exports). */
export function addressOneLine(a: AddressLike): string {
  const { unit, street } = addressLines(a);
  return [unit, street].filter(Boolean).join(", ") || "—";
}

/** Collapse stray spaces and tidy "street , suburb" into "street, suburb". */
export function tidyAddressText(text: string | null | undefined): string {
  return (text || "")
    .replace(/\s*,\s*/g, ", ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * The address to print for a booking.
 *
 * The text captured on the booking is authoritative — it is what staff saw when
 * they booked the visit — so it wins over the saved address record, whose
 * `formatted_address` is only the street Google knows (no unit / complex name).
 * A unit line the booking text is missing is prepended so it can never be lost.
 */
export function bookingAddress(
  serviceAddressText: string | null | undefined,
  address: AddressLike | null | undefined,
): string {
  const captured = tidyAddressText(serviceAddressText);
  const unit = tidyAddressText(unitLine(address ?? {}));
  if (!captured) {
    const street = address ? streetLine(address) : "";
    return [unit, street].filter(Boolean).join(", ");
  }
  if (unit && !captured.toLowerCase().includes(unit.toLowerCase())) {
    return [unit, captured].join(", ");
  }
  return captured;
}
