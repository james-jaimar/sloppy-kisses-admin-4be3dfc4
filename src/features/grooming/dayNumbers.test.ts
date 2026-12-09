import { describe, it, expect } from "vitest";
import { groomDayNumbers, groupGroomDayJobs, type GroomDayJob } from "./dayNumbers";

const jobs: GroomDayJob[] = [
  { id: "whiskey", customer_id: "bronwyn", waiting_number: 2, start_at: "08:00", station: "Station 3", pets: [{ id: "whiskey-pet" }, { id: "third-pet" }] },
  { id: "gizmo", customer_id: "marc", waiting_number: 3, start_at: "08:30", station: "Station 2", pets: [{ id: "gizmo-pet" }] },
  { id: "tequila", customer_id: "bronwyn", waiting_number: 2, start_at: "08:30", station: "Station 1", pets: [{ id: "tequila-pet" }] },
];

describe("grooming waiting-area numbers", () => {
  it("gives all of a customer's dogs ONE number, including separate appointments", () => {
    const numbers = groomDayNumbers(jobs);
    expect(numbers.get("whiskey:whiskey-pet")).toBe(2);
    expect(numbers.get("whiskey:third-pet")).toBe(2);
    expect(numbers.get("tequila:tequila-pet")).toBe(2);
    expect(numbers.get("gizmo:gizmo-pet")).toBe(3);
  });

  it("does not change allocated numbers when appointments move or a new family is added", () => {
    const changed = jobs.map((j) => ({ ...j, start_at: j.id === "whiskey" ? "16:00" : j.start_at, station: "Station 10" }));
    changed.unshift({ id: "new", customer_id: "new-family", waiting_number: 4, start_at: "07:00", station: "Station 1", pets: [{ id: "new-pet" }] });
    const numbers = groomDayNumbers(changed.reverse());
    for (const [key, number] of groomDayNumbers(jobs)) expect(numbers.get(key)).toBe(number);
    expect(numbers.get("new:new-pet")).toBe(4);
  });

  it("does not reuse or close a gap after another family's appointment is removed", () => {
    const numbers = groomDayNumbers(jobs.filter((j) => j.customer_id !== "bronwyn"));
    expect(numbers.get("gizmo:gizmo-pet")).toBe(3);
  });

  it("never invents an unstable number when the saved number is unavailable", () => {
    expect(groomDayNumbers([{ ...jobs[0], waiting_number: null }]).size).toBe(0);
  });

  it("keeps family rows together without joining unrelated unknown owners", () => {
    const unknowns = [
      { id: "unknown-a", start_at: "09:00", station: "Station 1", pets: [{ id: "p1" }] },
      { id: "unknown-b", start_at: "09:00", station: "Station 2", pets: [{ id: "p2" }] },
    ];
    expect(groupGroomDayJobs([...jobs, ...unknowns]).map((g) => g.map((j) => j.id)))
      .toEqual([["whiskey", "tequila"], ["gizmo"], ["unknown-a"], ["unknown-b"]]);
  });
});