import { describe, expect, it } from "vitest";
import { bookingAddress, tidyAddressText } from "./format";

// The van route sheet used to print only `formatted_address`, which Google
// returns without the unit / complex name — "23 Ixia Creek Estate" vanished.
describe("bookingAddress", () => {
  it("keeps the full address captured on the booking", () => {
    const text = "23 Ixia Creek Estate  Girdwood street , Boskruin, Randburg, 2188";
    expect(bookingAddress(text, { address_line_2: "23 Ixia Creek Estate  Girdwood street " })).toBe(
      "23 Ixia Creek Estate Girdwood street, Boskruin, Randburg, 2188",
    );
  });

  it("prepends the saved unit line when the booking text omits it", () => {
    expect(
      bookingAddress("Douglas Rd, Sundowner, Randburg, 2161", {
        address_line_2: "21 Drysdale Manor",
        formatted_address: "Douglas Rd, Sundowner, Randburg, 2161",
      }),
    ).toBe("21 Drysdale Manor, Douglas Rd, Sundowner, Randburg, 2161");
  });

  it("falls back to unit + street when the booking captured no text", () => {
    expect(
      bookingAddress(null, {
        address_line_2: "21 Drysdale Manor",
        formatted_address: "Boskruin, Randburg, 2188",
      }),
    ).toBe("21 Drysdale Manor, Boskruin, Randburg, 2188");
  });

  it("returns nothing when there is no address at all", () => {
    expect(bookingAddress(null, null)).toBe("");
    expect(bookingAddress("   ", { address_line_2: "  " })).toBe("");
  });
});

describe("tidyAddressText", () => {
  it("collapses doubled spaces and stray spaces before commas", () => {
    expect(tidyAddressText("23 Ixia Creek Estate  Girdwood street , Boskruin, Randburg, 2188")).toBe(
      "23 Ixia Creek Estate Girdwood street, Boskruin, Randburg, 2188",
    );
  });
});
