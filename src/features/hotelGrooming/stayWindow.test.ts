import { describe, expect, it } from "vitest";
import {
  isHotelGroomCheckoutDay,
  isHotelGroomWithinWindow,
  resolveHotelGroomWindow,
} from "./stayWindow";

const checkoutOnlyRequest = {
  window_start: "2027-01-03",
  window_end: "2027-01-03",
};

const dolcesStay = {
  startAt: "2026-12-25T07:00:00+00:00",
  endAt: "2027-01-03T07:00:00+00:00",
};

describe("hotel groom stay windows", () => {
  it("uses the full parent stay for an older checkout-only request", () => {
    expect(resolveHotelGroomWindow(checkoutOnlyRequest, dolcesStay)).toEqual({
      start: "2026-12-25",
      end: "2027-01-03",
    });
  });

  it("allows Dolce's groom on 2 January, the day before checkout", () => {
    const window = resolveHotelGroomWindow(checkoutOnlyRequest, dolcesStay);
    expect(isHotelGroomWithinWindow("2027-01-02T09:00:00", window)).toBe(true);
    expect(isHotelGroomCheckoutDay("2027-01-02T09:00:00", window.end)).toBe(false);
  });

  it("keeps the checkout-day discount identification and actual stay boundary", () => {
    const window = resolveHotelGroomWindow(checkoutOnlyRequest, dolcesStay);
    expect(isHotelGroomCheckoutDay("2027-01-03T09:00:00", window.end)).toBe(true);
    expect(isHotelGroomWithinWindow("2027-01-04T09:00:00", window)).toBe(false);
  });
});
