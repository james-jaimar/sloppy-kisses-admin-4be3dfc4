import { stayDiscountTotals, type StayDiscount } from "@/features/hotelCattery/stayDiscount";

export type VisitDiscountScope = "first" | "all";
export interface VisitDiscountRules { enabled?: boolean | null; maxPct?: number | null }

export const NO_VISIT_DISCOUNT: StayDiscount = { mode: "amount", percentage: 0, amount: 0 };

const money = (value: number) => Math.round((value + Number.EPSILON) * 100) / 100;

/** Rand taken off one visit: never more than the visit total or the tenant's maximum. */
export function visitDiscountAmount(visitTotal: number, discount: StayDiscount, rules: VisitDiscountRules = {}): number {
  if (rules.enabled === false) return 0;
  const total = Number.isFinite(visitTotal) ? Math.max(0, visitTotal) : 0;
  const maxPct = Math.min(100, Math.max(0, Number(rules.maxPct ?? 100)));
  return Math.min(stayDiscountTotals(total, discount).manual, money(total * maxPct / 100));
}

/** Columns saved on the visit's first booking; the invoice line is written from these. */
export function visitDiscountFields(visitTotal: number, discount: StayDiscount, reason: string, rules: VisitDiscountRules = {}) {
  const amount = visitDiscountAmount(visitTotal, discount, rules);
  const asEntered = discount.mode === "percentage" && amount === stayDiscountTotals(Math.max(0, visitTotal), discount).manual;
  return {
    visit_discount_zar: amount,
    visit_discount_pct: amount > 0 && asEntered ? Math.min(100, discount.percentage) : null,
    visit_discount_reason: amount > 0 ? reason.trim() || null : null,
  };
}

/** A repeat series discounts the first visit only unless staff choose every visit. */
export function discountedVisitDays(days: string[], scope: VisitDiscountScope): string[] {
  return scope === "all" ? days : days.slice(0, 1);
}
