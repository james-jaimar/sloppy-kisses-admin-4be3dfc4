import { describe, expect, it } from "vitest";
import { discountedVisitDays, visitDiscountAmount, visitDiscountFields } from "./visitDiscount";

describe("grooming visit discount", () => {
  it("takes 10% off the whole visit, travel fee included", () => {
    expect(visitDiscountAmount(555, { mode: "percentage", percentage: 10, amount: 0 })).toBe(55.5);
  });
  it("takes a fixed R100 off the visit total", () => {
    expect(visitDiscountAmount(900, { mode: "amount", percentage: 0, amount: 100 })).toBe(100);
  });
  it("never exceeds the visit total", () => {
    expect(visitDiscountAmount(445, { mode: "amount", percentage: 0, amount: 600 })).toBe(445);
  });
  it("respects the maximum set in Grooming settings and the off switch", () => {
    const half = { mode: "percentage" as const, percentage: 50, amount: 0 };
    expect(visitDiscountAmount(1000, half, { maxPct: 20 })).toBe(200);
    expect(visitDiscountAmount(1000, half, { enabled: false })).toBe(0);
  });
  it("saves the percentage and reason for the invoice line, and nothing when there is no discount", () => {
    expect(visitDiscountFields(555, { mode: "percentage", percentage: 10, amount: 0 }, " Goodwill ")).toEqual(
      { visit_discount_zar: 55.5, visit_discount_pct: 10, visit_discount_reason: "Goodwill" });
    expect(visitDiscountFields(555, { mode: "amount", percentage: 0, amount: 100 }, "Staff").visit_discount_pct).toBeNull();
    expect(visitDiscountFields(555, { mode: "amount", percentage: 0, amount: 0 }, "Staff")).toEqual(
      { visit_discount_zar: 0, visit_discount_pct: null, visit_discount_reason: null });
  });
  it("discounts only the first visit of a repeat series unless every visit is chosen", () => {
    const days = ["2026-12-21", "2027-01-18", "2027-02-15"];
    expect(discountedVisitDays(days, "first")).toEqual(["2026-12-21"]);
    expect(discountedVisitDays(days, "all")).toEqual(days);
  });
});
