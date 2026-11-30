import { describe, expect, it } from "vitest";
import { groomingHandoff } from "./hotelGuest";

describe("grooming hotel handoff", () => {
  it("returns a ready hotel groom to its hotel, even when it also has daycare attendance", () => {
    expect(groomingHandoff("ready", "hotel-stay-94", true)).toBe("hotel");
  });
  it("does not treat requested hotel grooms as ready", () => {
    expect(groomingHandoff("requested", "hotel-stay-94", false)).toBeNull();
  });
  it("preserves daycare and owner collection for standalone ready grooms", () => {
    expect(groomingHandoff("ready", null, true)).toBe("daycare");
    expect(groomingHandoff("ready", null, false)).toBe("collection");
  });
});