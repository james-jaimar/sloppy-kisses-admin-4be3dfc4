import { describe, expect, it } from "vitest";
import { invoiceRangeBounds } from "./invoiceRange";
const now = new Date(2026, 11, 11);
describe("invoiceRangeBounds", () => {
  it("this month", () => expect(invoiceRangeBounds("this_month", now)).toEqual({ from: "2026-12-01", to: "2026-12-31" }));
  it("last month", () => expect(invoiceRangeBounds("last_month", now)).toEqual({ from: "2026-11-01", to: "2026-11-30" }));
  it("this quarter", () => expect(invoiceRangeBounds("this_quarter", now)).toEqual({ from: "2026-10-01", to: "2026-12-31" }));
  it("last quarter", () => expect(invoiceRangeBounds("last_quarter", now)).toEqual({ from: "2026-07-01", to: "2026-09-30" }));
  it("all", () => expect(invoiceRangeBounds("all", now)).toBeNull());
});
