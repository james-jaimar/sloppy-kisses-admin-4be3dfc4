import { describe, expect, it } from "vitest";
import { currentQuotes } from "./currentQuotes";

const original = {
  id: "QU-4925", tenant_id: "sloppy-kisses", customer_id: "namicka", booking_id: "BK00538",
  converted_invoice_id: null as string | null, status: "accepted", service_type: "hotel_dog",
  accommodation_type: "puppy_palace", start_at: "2026-12-28T09:00:00+02:00", end_at: "2026-12-29T09:00:00+02:00",
  pet_ids: ["blaze"], total: 445, created_at: "2026-12-02T11:27:16Z", accepted_at: "2026-12-02T11:27:49Z",
};
const copy = { ...original, id: "QU-4926", converted_invoice_id: "INV-70230",
  created_at: "2026-12-02T11:27:57Z", accepted_at: "2026-12-02T11:27:57Z" };

describe("current quote lists", () => {
  it("shows one R445 quote for Namicka's confirmed stay without modifying history", () => {
    const rows = [copy, original];
    expect(currentQuotes(rows).map(q => q.id)).toEqual(["QU-4926"]);
    expect(rows).toEqual([copy, original]);
    expect(original.converted_invoice_id).toBeNull();
  });
  it("keeps distinct dates, pets and amounts", () => {
    for (const change of [{ total: 500 }, { end_at: "2026-12-30T09:00:00+02:00" }, { pet_ids: ["other"] }]) {
      expect(currentQuotes([copy, { ...original, ...change }])).toHaveLength(2);
    }
  });
  it("never merges different tenants, customers or bookings", () => {
    for (const change of [{ tenant_id: "other" }, { customer_id: "other" }, { booking_id: "other" }]) {
      expect(currentQuotes([copy, { ...original, ...change }])).toHaveLength(2);
    }
  });
  it("keeps sent, draft and expired quote history", () => {
    for (const status of ["sent", "draft", "expired"]) expect(currentQuotes([copy, { ...original, status }])).toHaveLength(2);
  });
  it("keeps independently created quotes rather than assuming every billed quote is a copy", () => {
    expect(currentQuotes([{ ...copy, created_at: "2026-12-01T09:00:00Z" }, original])).toHaveLength(2);
  });
  it("retains the original when its successor is not available in the list", () => {
    expect(currentQuotes([original])).toEqual([original]);
  });
});