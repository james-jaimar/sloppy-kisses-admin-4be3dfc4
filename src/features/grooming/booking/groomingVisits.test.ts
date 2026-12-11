import { describe, expect, it } from "vitest";
import { groomingVisits, visitSummary, visitWindow, type VisitBooking } from "../../../../supabase/functions/_shared/grooming-visits";
import { renderCustomerTemplate } from "../../../../supabase/functions/_shared/customer-template";
import { planDogTimes } from "./dogPlan";

const booking = (id: string, start: string, end: string, extra: Partial<VisitBooking> = {}): VisitBooking => ({
  id, tenant_id: "tenant", customer_id: "owner", booking_group_id: "group", service_type: "grooming_mobile", resource_id: "van",
  start_at: `2026-12-01T${start}:00+02:00`, end_at: `2026-12-01T${end}:00+02:00`,
  booking_pets: [{ pet: { id, name: id } }], ...extra,
});

describe("customer grooming visit windows", () => {
  it("keeps appointment time but never exposes the 14:50 scheduling finish", () => {
    const rows = [booking("Spike", "14:00", "14:50", { service_type: "grooming_inhouse" })];
    expect(visitSummary(rows)).toContain("14:00");
    expect(visitSummary(rows)).not.toContain("14:50");
    expect(visitWindow(rows)?.end).toBe("2026-12-01T12:50:00.000Z");
  });
  it("hides finish values from legacy single and grouped grooming templates", () => {
    for (const service_type of ["grooming_inhouse", "grooming_mobile"]) {
      const ctx = { booking: { service_type, start_at: "14:00", end_at: "14:50" }, appointment: { estimated_finish: "15:20" }, change: { new_end: "16:10" }, payload: { to_end: "17:30" } };
      const output = renderCustomerTemplate("{{booking.start_at}} · Estimated finish about {{booking.end_at}}\n<p>Estimated completion: {{appointment.estimated_finish}}</p>{{change.new_end}} {{payload.to_end}}", ctx);
      expect(output).toContain("14:00");
      for (const end of ["14:50", "15:20", "16:10", "17:30"]) expect(output).not.toContain(end);
    }
  });
  it("retains real hotel departure times in shared templates", () => {
    expect(renderCustomerTemplate("{{booking.start_at}} — {{booking.end_at}}", { booking: { service_type: "hotel_dog", start_at: "08:00", end_at: "10:30" } })).toBe("08:00 — 10:30");
  });
  it("reports one mobile arrival at 10:00 and finish at 11:50 from sequential dogs", () => {
    const rows = [booking("one", "10:00", "10:50"), booking("two", "10:50", "11:20"), booking("three", "11:20", "11:50")];
    expect(groomingVisits(rows)).toHaveLength(1);
    expect(visitWindow(rows)).toEqual({ start: "2026-12-01T08:00:00.000Z", end: "2026-12-01T09:50:00.000Z", pets: ["one", "two", "three"] });
  });
  it("uses earliest drop-off and latest finish for constrained parlour capacity", () => {
    const rows = [booking("one", "10:00", "11:30", { service_type: "grooming_inhouse", resource_id: "station1" }), booking("two", "10:30", "12:30", { service_type: "grooming_inhouse", resource_id: "station2" })];
    expect(groomingVisits(rows)).toHaveLength(1);
    expect(visitWindow(rows)?.end).toBe("2026-12-01T10:30:00.000Z");
  });
  it("never combines repeat days, unrelated owners, vans, addresses or cancelled dogs", () => {
    const first = booking("one", "10:00", "11:00");
    expect(groomingVisits([first,
      { ...first, id: "tomorrow", start_at: "2026-12-02T10:00:00+02:00" },
      { ...first, id: "owner2", customer_id: "other" },
      { ...first, id: "van2", resource_id: "other" },
      { ...first, id: "address2", service_address_id: "other" },
      { ...first, id: "cancelled", status: "cancelled" },
    ])).toHaveLength(6);
  });
  it("deduplicates pet identities, not duplicate dog names", () => {
    const rows = [booking("one", "10:00", "11:00"), booking("one", "11:00", "12:00"), booking("two", "12:00", "13:00", { booking_pets: [{ pet: { id: "two", name: "one" } }] })];
    expect(visitWindow(rows)?.pets).toEqual(["one", "one"]);
  });
});

describe("grooming scheduling stays operationally accurate", () => {
  const baseStart = new Date(2026, 11, 1, 10, 0);
  const resources = [1, 2, 3, 4].map(i => ({ id: `station${i}`, name: `Station ${i}` }));
  const pets = [1, 2, 3, 4].map(i => ({ petId: `dog${i}`, durationMinutes: 60 }));
  it("seats four in-house dogs simultaneously across four stations", () => {
    const slots = planDogTimes({ mode: "together", baseStart, resources, pets, busy: [] });
    expect(slots?.map(s => s.start.getTime())).toEqual(pets.map(() => baseStart.getTime()));
    expect(new Set(slots?.map(s => s.resourceId)).size).toBe(4);
  });
  it("keeps mobile dogs sequential on one van", () => {
    const slots = planDogTimes({ mode: "back_to_back", baseStart, resources: [{ id: "van", name: "Van" }], pets: [{ petId: "one", durationMinutes: 50 }, { petId: "two", durationMinutes: 60 }], busy: [] });
    expect(slots?.[1]?.start.getTime()).toBe(baseStart.getTime() + 50 * 60000);
    expect(slots?.[1]?.end.getTime()).toBe(baseStart.getTime() + 110 * 60000);
    expect(slots?.map(s => s.resourceId)).toEqual(["van", "van"]);
  });
  it("uses free stations before pushing excess dogs later", () => {
    const slots = planDogTimes({ mode: "together", baseStart, resources, pets, busy: [{ resource_id: "station1", start_at: baseStart.toISOString(), end_at: new Date(baseStart.getTime() + 30 * 60000).toISOString() }] });
    expect(slots?.slice(0, 3).map(s => s.start.getTime())).toEqual([baseStart.getTime(), baseStart.getTime(), baseStart.getTime()]);
    expect(slots?.[3]?.start.getTime()).toBe(baseStart.getTime() + 30 * 60000);
  });
});