import type { DaycareEnrolment } from "./queries";

export interface HouseholdDog {
  enrolment: DaycareEnrolment;
  /** Plan price, or the special monthly price when one is set. */
  basePrice: number;
  special: boolean;
  discountPct: number;
  amount: number;
}

export interface Household {
  customerId: string;
  name: string;
  customerNumber: string | null;
  dogs: HouseholdDog[];
  /** A normal full month for the active dogs, before credits. */
  monthlyTotal: number;
}

const round2 = (n: number) => Math.round(n * 100) / 100;

/**
 * One row per client, priced the way monthly billing does (_daycare_billing_rows):
 * the highest-priced dog pays full price, each additional dog gets the additional-dog
 * discount, and a special monthly price is charged exactly as entered.
 */
export function groupHouseholds(rows: DaycareEnrolment[], extraDogDiscountPct: number): Household[] {
  const map = new Map<string, DaycareEnrolment[]>();
  for (const r of rows) map.set(r.customer_id, [...(map.get(r.customer_id) ?? []), r]);

  const out: Household[] = [];
  for (const [customerId, list] of map) {
    const priced = list.map((enrolment) => {
      const special = enrolment.monthly_price_override != null;
      const basePrice = Number(special ? enrolment.monthly_price_override : enrolment.plan?.price ?? 0);
      return { enrolment, basePrice, special };
    });
    // Rank the dogs that are billed; on equal prices the plan-priced dog takes the full-price place.
    const ranked = priced
      .filter((d) => d.enrolment.active)
      .sort((a, b) => b.basePrice - a.basePrice || Number(a.special) - Number(b.special) || a.enrolment.id.localeCompare(b.enrolment.id));
    const rank = new Map(ranked.map((d, i) => [d.enrolment.id, i]));
    const dogs: HouseholdDog[] = priced
      .map((d) => {
        const discountPct = (rank.get(d.enrolment.id) ?? 0) > 0 && !d.special ? extraDogDiscountPct : 0;
        return { ...d, discountPct, amount: round2(d.basePrice - round2((d.basePrice * discountPct) / 100)) };
      })
      .sort((a, b) => (a.enrolment.pet?.name ?? "").localeCompare(b.enrolment.pet?.name ?? ""));
    const first = list[0];
    out.push({
      customerId,
      name: first.customer?.full_name ?? "—",
      customerNumber: first.customer?.customer_number ?? null,
      dogs,
      monthlyTotal: round2(dogs.filter((d) => d.enrolment.active).reduce((s, d) => s + d.amount, 0)),
    });
  }
  return out.sort((a, b) => a.name.localeCompare(b.name));
}
