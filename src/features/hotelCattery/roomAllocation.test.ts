import { describe, expect, it } from "vitest";
import { hotelResourceType, petsInRoom, roomAllowsPet } from "./roomAllocation";

describe("mixed-pet hotel rooms", () => {
  const booking = { resource_id: "dog-room", resource: { type: "hotel_area" } };
  const pets = [
    { species: "dog", resource_id: "dog-room" },
    { species: "cat", resource_id: "cat-room" },
  ];
  it("keeps Bird Hotel rooms separate from dog and cat rooms", () => {
    const birdRoom = { type: "hotel_area", hotel_species: "other" };
    expect(roomAllowsPet(birdRoom, "other")).toBe(true);
    expect(roomAllowsPet(birdRoom, "dog")).toBe(false);
    expect(roomAllowsPet(birdRoom, "cat")).toBe(false);
    expect(roomAllowsPet({ type: "hotel_area" }, "other")).toBe(false);
    expect(petsInRoom([{ species: "other" }, { species: "dog" }], { resource_id: "bird-room", resource: birdRoom }, "bird-room")).toEqual([{ species: "other" }]);
  });
  it("assigns cats to Cat Hotel areas and dogs to Dog Hotel areas", () => {
    expect(hotelResourceType("cat")).toBe("cattery_area");
    expect(hotelResourceType("dog")).toBe("hotel_area");
  });
  it("counts each mixed-stay pet only in its own room", () => {
    expect(petsInRoom(pets, booking, "dog-room")).toEqual([pets[0]]);
    expect(petsInRoom(pets, booking, "cat-room")).toEqual([pets[1]]);
  });
  it("never places a legacy unassigned cat in a booking-wide dog room", () => {
    const legacy = [{ species: "dog" }, { species: "cat" }];
    expect(petsInRoom(legacy, booking, "dog-room")).toEqual([legacy[0]]);
    expect(petsInRoom(legacy, booking, null)).toEqual([legacy[1]]);
  });
});