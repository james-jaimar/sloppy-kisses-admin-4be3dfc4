/** Package price after the configured hotel stay discount, independent of grooming day. */
export function hotelGroomPrice(listPrice: number, discountPct: number): number {
  const pct = Math.min(100, Math.max(0, discountPct || 0));
  return Math.round(listPrice * (1 - pct / 100) * 100) / 100;
}
