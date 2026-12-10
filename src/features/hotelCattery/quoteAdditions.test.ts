import { describe, expect, it } from "vitest";
import { hotelShopPayload, hotelShopTotal, hotelTransportPreview } from "./quoteAdditions";

describe("Hotel booking quote additions", () => {
  it("charges R140 once for collection, not per pet or night", () => {
    expect(hotelTransportPreview(true, false, 140).map(row => row.total)).toEqual([140]);
  });
  it("charges R140 once for drop-off", () => {
    expect(hotelTransportPreview(false, true, 140).map(row => row.total)).toEqual([140]);
  });
  it("includes both requested trips for R280", () => {
    expect(hotelTransportPreview(true, true, 140).reduce((sum, row) => sum + row.total, 0)).toBe(280);
  });
  it("adds no trips when neither is requested", () => {
    expect(hotelTransportPreview(false, false, 140)).toEqual([]);
  });
  it("respects configured suburb fees, including a free trip", () => {
    expect(hotelTransportPreview(true, false, 140, { Bryanston: 175 }, "Bryanston")[0].total).toBe(175);
    expect(hotelTransportPreview(true, false, 140, { Bryanston: 0 }, "Bryanston")[0].total).toBe(0);
  });
  it("includes shop quantities at catalog prices without stay discounts", () => {
    expect(hotelShopTotal([{ product_id: "food", description: "Food", quantity: 3, unit_price: 25.5 }])).toBe(76.5);
  });
  it("sends product identity and quantity only so the server owns pricing", () => {
    expect(hotelShopPayload([{ product_id: "food", description: "Food", quantity: 2, unit_price: 1 }])).toEqual([{ product_id: "food", quantity: 2 }]);
  });
});