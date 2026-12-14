import { describe, expect, it } from "vitest";
import { familyStopRows } from "./familyStops";

const appointment = { id: "a", customer_id: "family-1", service_address_id: "address-1", resource_id: "van-1", start_at: "2026-12-15T06:00:00Z" };
describe("mobile family stops", () => {
  it("numbers six dogs at two family stops as 1, blank, blank, 2, blank, blank", () => {
    const rows = familyStopRows(Array.from({ length: 6 }, (_, i) => ({ ...appointment, id: String(i),
      customer_id: i < 3 ? "family-1" : "family-2", start_at: `2026-12-15T${String(6 + i).padStart(2, "0")}:00:00Z` })));
    expect(rows.map(r => r.numberLabel)).toEqual(["1", "", "", "2", "", ""]);
    expect(new Set(rows.map(r => r.stopNumber)).size).toBe(2);
  });
  it("keeps families together in first appointment order without dropping dogs", () => {
    const rows = familyStopRows([appointment, { ...appointment, id: "b", customer_id: "family-2", start_at: "2026-12-15T07:00:00Z" },
      { ...appointment, id: "c", start_at: "2026-12-15T08:00:00Z" }]);
    expect(rows.map(r => r.appointment.id)).toEqual(["a", "c", "b"]);
    expect(rows.map(r => r.numberLabel)).toEqual(["1", "", "2"]);
  });
  it("separates another address, van, customer or local day", () => {
    for (const changes of [{ service_address_id: "address-2" }, { resource_id: "van-2" }, { customer_id: "family-2" }, { start_at: "2026-12-16T06:00:00Z" }]) {
      expect(familyStopRows([appointment, { ...appointment, ...changes, id: "b" }]).map(r => r.numberLabel)).toEqual(["1", "2"]);
    }
  });
  it("restarts numbering for each separately rendered van", () => {
    expect(familyStopRows([{ ...appointment, resource_id: "van-2" }])[0].numberLabel).toBe("1");
  });
  it("uses a saved address when no address ID exists, never customer names", () => {
    const row = { ...appointment, service_address_id: null, address: "12 Road" };
    expect(familyStopRows([row, { ...row, id: "b", address: " 12 ROAD " }]).map(r => r.numberLabel)).toEqual(["1", ""]);
    expect(familyStopRows([{ ...appointment, customer_id: null }, { ...appointment, customer_id: null, id: "b" }]).map(r => r.numberLabel)).toEqual(["1", "2"]);
  });
});