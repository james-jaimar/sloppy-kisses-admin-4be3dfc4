import { describe, it, expect } from "vitest";
import { groomDayNumbers, groupGroomDayJobs } from "./dayNumbers";
describe("groomDayNumbers", () => {
  it("numbers 8am dogs by station, then later dogs, one per dog", () => {
    const m = groomDayNumbers([
      { id: "c", start_at: "2026-11-25T09:00:00Z", station: "Station 1", pets: [{ id: "x" }, { id: "y" }] },
      { id: "b", start_at: "2026-11-25T08:00:00Z", station: "Station 2", pets: [{ id: "p" }] },
      { id: "a", start_at: "2026-11-25T08:00:00Z", station: "Station 1", pets: [{ id: "l" }] },
    ]);
    expect(m.get("a:l")).toBe(1);
    expect(m.get("b:p")).toBe(2);
    expect(m.get("c:x")).toBe(3);
    expect(m.get("c:y")).toBe(4);
  });
  it("keeps Whiskey and Tequila consecutive ahead of Gizmo despite staggered slots", () => {
    const jobs = [
      { id: "gizmo", customer_id: "marc", start_at: "2026-12-09T08:30:00Z", station: "Station 2", pets: [{ id: "gizmo-pet" }] },
      { id: "tequila", customer_id: "bronwyn", start_at: "2026-12-09T08:30:00Z", station: "Station 3", pets: [{ id: "tequila-pet" }] },
      { id: "nelly", customer_id: "renaldo", start_at: "2026-12-09T08:00:00Z", station: "Station 1", pets: [{ id: "nelly-pet" }] },
      { id: "whiskey", customer_id: "bronwyn", start_at: "2026-12-09T08:00:00Z", station: "Station 3", pets: [{ id: "whiskey-pet" }] },
    ];
    expect(groupGroomDayJobs(jobs).flat().map((j) => j.id)).toEqual(["nelly", "whiskey", "tequila", "gizmo"]);
    expect([...groomDayNumbers(jobs)]).toEqual([
      ["nelly:nelly-pet", 1], ["whiskey:whiskey-pet", 2], ["tequila:tequila-pet", 3], ["gizmo:gizmo-pet", 4],
    ]);
    expect(groupGroomDayJobs(jobs.slice().reverse())).toEqual(groupGroomDayJobs(jobs));
  });
  it("groups by account identity across stations without joining unknown owners", () => {
    const jobs = [
      { id: "a", customer_id: "family", start_at: "08:00", station: "Station 2", pets: [{ id: "p1" }, { id: "p2" }] },
      { id: "b", customer_id: null, start_at: "08:30", station: "Station 1", pets: [{ id: "p3" }] },
      { id: "c", customer_id: "family", start_at: "09:00", station: "Station 10", pets: [{ id: "p4" }] },
      { id: "d", customer_id: null, start_at: "09:30", station: "Station 2", pets: [{ id: "p5" }] },
      { id: "e", customer_id: "other", start_at: "10:00", station: "Station 2", pets: [{ id: "p6" }] },
    ];
    expect(groupGroomDayJobs(jobs).map((g) => g.map((j) => j.id))).toEqual([["a", "c"], ["b"], ["d"], ["e"]]);
    expect([...groomDayNumbers(jobs).values()]).toEqual([1, 2, 3, 4, 5, 6]);
    expect(groomDayNumbers(jobs).get("c:p4")).toBe(3);
  });
});
