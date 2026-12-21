import { describe, expect, it } from "vitest";
import { groupHouseholds } from "./households";
import type { DaycareEnrolment } from "./queries";

let n = 0;
function dog(customer: string, pet: string, planPrice: number, special: number | null = null, active = true): DaycareEnrolment {
  n += 1;
  return {
    id: `e${String(n).padStart(3, "0")}`, tenant_id: "t", pet_id: `p${n}`, customer_id: customer, daycare_plan_id: "plan",
    start_date: "2026-11-23", end_date: null, selected_days: ["mon"], active, notes: null, invoice_id: null,
    monthly_price_override: special,
    pet: { id: `p${n}`, name: pet, species: "dog", breed: null },
    customer: { id: customer, full_name: customer, customer_number: "SK1" },
    plan: { id: "plan", name: "plan", price: planPrice, days_per_week: 1 },
  };
}

describe("groupHouseholds", () => {
  it("lists one row per client with every dog on it", () => {
    const rows = groupHouseholds([dog("Brenda", "Slipper", 1100), dog("Amy", "Rex", 2100), dog("Brenda", "Tsala", 1100)], 10);
    expect(rows.map((h) => [h.name, h.dogs.length])).toEqual([["Amy", 1], ["Brenda", 2]]);
  });

  it("gives each additional dog 10% off: 1100 + 990 + 990", () => {
    const [h] = groupHouseholds([dog("B", "a", 1100), dog("B", "b", 1100), dog("B", "c", 1100)], 10);
    expect(h.monthlyTotal).toBe(3080);
  });

  it("charges the highest-priced dog in full: 3150 + 1890", () => {
    const [h] = groupHouseholds([dog("K", "Gose", 2100), dog("K", "Zoey", 3150)], 10);
    expect(h.monthlyTotal).toBe(5040);
  });

  it("charges special prices exactly as entered: 970 + 873", () => {
    const [h] = groupHouseholds([dog("Z", "Zara", 1100, 970), dog("Z", "Juca", 1100, 873)], 10);
    expect(h.monthlyTotal).toBe(1843);
    expect(h.dogs.every((d) => d.discountPct === 0)).toBe(true);
  });

  it("keeps the plan-priced dog at full price beside an equal special price: 1100 + 1100", () => {
    const [h] = groupHouseholds([dog("C", "Max", 1100, 1100), dog("C", "Hugo", 1100)], 10);
    expect(h.monthlyTotal).toBe(2200);
  });

  it("leaves inactive enrolments out of the monthly total", () => {
    const [h] = groupHouseholds([dog("L", "Ragnar", 2100), dog("L", "Old", 2100, null, false)], 10);
    expect(h.monthlyTotal).toBe(2100);
    expect(h.dogs).toHaveLength(2);
  });
});
