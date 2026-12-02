import { describe, expect, it } from "vitest";
import { stayDiscountTotals, switchStayDiscount, type StayDiscount } from "./stayDiscount";

describe("Hotel stay discounts", () => {
  const fixed: StayDiscount = { mode: "amount", amount: 1846.16, percentage: 0 };
  it("deducts the exact daycare credit of R1846.16 from R5600", () => {
    expect(stayDiscountTotals(5600, fixed)).toEqual({ manual: 1846.16, automatic: 0, total: 1846.16, net: 3753.84 });
  });
  it("preserves the value through repeated Rand/percentage switches and saved JSON readback", () => {
    let value = fixed;
    for (let i = 0; i < 20; i++) {
      value = switchStayDiscount(value, "percentage", 5600);
      value = JSON.parse(JSON.stringify(value));
      expect(stayDiscountTotals(5600, value).manual).toBe(1846.16);
      value = switchStayDiscount(value, "amount", 5600);
      expect(value.amount).toBe(1846.16);
    }
  });
  it("accepts fractional percentages such as 12.5%", () => {
    expect(stayDiscountTotals(5600, { mode: "percentage", percentage: 12.5, amount: 0 }).manual).toBe(700);
  });
  it("keeps fixed credit fixed when stay prices change", () => {
    expect(stayDiscountTotals(6000, fixed).manual).toBe(1846.16);
  });
  it("keeps percentage proportional when stay prices change", () => {
    expect(stayDiscountTotals(6000, { mode: "percentage", percentage: 12.5, amount: 0 }).manual).toBe(750);
  });
  it("caps manual plus automatic discounts at accommodation only", () => {
    expect(stayDiscountTotals(1000, { mode: "amount", amount: 1846.16, percentage: 0 }, 10)).toEqual({ automatic: 100, manual: 900, total: 1000, net: 0 });
  });
  it("retains equivalent manual credit with automatic long-stay discount", () => {
    expect(stayDiscountTotals(5600, switchStayDiscount(fixed, "percentage", 5600, 10), 10).total).toBe(2406.16);
  });
  it("handles switching with no priced stay without NaN", () => {
    expect(switchStayDiscount({ mode: "percentage", percentage: 10, amount: 0 }, "amount", 0).amount).toBe(0);
  });
});