export type StayDiscountMode = "percentage" | "amount";
export interface StayDiscount {
  mode: StayDiscountMode;
  percentage: number;
  amount: number;
}

const money = (value: number) => Math.round((value + Number.EPSILON) * 100) / 100;
const positive = (value: number) => Number.isFinite(value) ? Math.max(0, value) : 0;

export function stayDiscountTotals(base: number, discount: StayDiscount, longStayPct = 0) {
  const gross = money(positive(base));
  const automatic = Math.min(gross, money(gross * Math.min(100, positive(longStayPct)) / 100));
  const requested = discount.mode === "amount"
    ? money(positive(discount.amount))
    : money(gross * Math.min(100, positive(discount.percentage)) / 100);
  const manual = Math.min(money(gross - automatic), requested);
  return { automatic, manual, total: money(automatic + manual), net: money(gross - automatic - manual) };
}

/** Conversion preserves the discount to the cent; display rounding never changes saved precision. */
export function switchStayDiscount(discount: StayDiscount, mode: StayDiscountMode, base: number, longStayPct = 0): StayDiscount {
  if (mode === discount.mode) return discount;
  const { manual } = stayDiscountTotals(base, discount, longStayPct);
  return { mode, amount: manual, percentage: base > 0 ? manual / base * 100 : 0 };
}