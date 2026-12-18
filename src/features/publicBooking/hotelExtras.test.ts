import { describe, expect, it } from "vitest";
import { priceHotelExtras } from "../../../supabase/functions/_shared/hotel-extras";

const catalog = [
  { id: "walk-id", code: "walk", name: "Walk", price_zar: 100, per_night: true },
  { id: "play-id", code: "late_checkout", name: "Stay & Play", price_zar: 250, per_night: false },
];
describe("hotel extras pricing and persisted quantities", () => {
  it("charges two total walks for each of two dogs, regardless of seven nights", () => {
    expect(priceHotelExtras(catalog, [{ code: "walk", quantity: 2 }], 2, 7)[0]).toMatchObject({ id: "walk-id", quantity: 4, billedQuantity: 4, total: 400, quantity_basis: "total" });
  });
  it("charges Stay & Play once for each dog, not for every night", () => {
    expect(priceHotelExtras(catalog, [{ code: "late_checkout", quantity: 1 }], 2, 7)[0]).toMatchObject({ quantity: 2, billedQuantity: 2, total: 500 });
  });
  it("late collection includes Stay & Play once without duplicating a carried selection", () => {
    expect(priceHotelExtras(catalog, [{ code: "late_checkout", quantity: 1 }], 2, 7, "Stay & Play 16:00–16:30")).toHaveLength(1);
  });
  it("morning collection removes the late collection extra", () => {
    expect(priceHotelExtras(catalog, [{ code: "late_checkout", quantity: 1 }], 2, 7, "09:00–09:30")).toEqual([]);
  });
  it("rejects fractions", () => { expect(() => priceHotelExtras(catalog, [{ code: "walk", quantity: 1.5 }], 2, 7)).toThrow(); });
  it("rejects extras outside the active tenant catalog", () => { expect(() => priceHotelExtras(catalog, [{ code: "other", quantity: 1 }], 2, 7)).toThrow(); });
  it("rejects duplicate selections", () => { expect(() => priceHotelExtras(catalog, [{ code: "walk", quantity: 1 }, { code: "walk", quantity: 2 }], 2, 7)).toThrow(); });
});
// Mixed stays: walks are dog-only — cats must not be charged.
it("charges walks for dogs only on mixed dog/cat stays", () => {
  const walkCatalog = [{ id: "w", code: "walk", name: "Walk", price_zar: 100, per_night: false }];
  // 3 pets (2 dogs + 1 cat), 1 walk per pet over the stay.
  expect(priceHotelExtras(walkCatalog, [{ code: "walk", quantity: 1 }], 3, 7, undefined, 2)[0])
    .toMatchObject({ quantity: 2, billedQuantity: 2, total: 200 });
});

it("charges 22 walks for two dogs and no walks for the cat on an 11-night mixed stay", () => {
  expect(priceHotelExtras(catalog, [{ code: "walk", quantity: 11 }], 3, 11, undefined, 2)[0]).toMatchObject({ quantity: 22, billedQuantity: 22, total: 2200 });
});
it("charges Stay & Play for two dogs, not the accompanying cat", () => {
  expect(priceHotelExtras(catalog, [{ code: "late_checkout", quantity: 1 }], 3, 11, undefined, 2)[0]).toMatchObject({ quantity: 2, total: 500 });
});
it("never charges dog-only extras for a cat-only stay", () => {
  expect(priceHotelExtras(catalog, [{ code: "walk", quantity: 11 }, { code: "late_checkout", quantity: 1 }], 1, 11, undefined, 0)).toEqual([]);
});

it("never charges dog-only extras for a bird-only stay", () => {
  expect(priceHotelExtras(catalog, [{ code: "walk", quantity: 3 }, { code: "late_checkout", quantity: 1 }], 2, 3, undefined, 0)).toEqual([]);
});
