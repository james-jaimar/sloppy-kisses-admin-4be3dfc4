import { describe, expect, it, vi } from "vitest";
const { rpc } = vi.hoisted(() => ({ rpc: vi.fn() }));
vi.mock("@/lib/supabase/client", () => ({ supabase: { rpc } }));
import { fetchGroomingWaitingNumbers } from "./waitingNumbers";

describe("saved family number reads", () => {
  it("reads the same stored family number for separate dog appointments on the selected day", async () => {
    rpc.mockResolvedValueOnce({ data: [{ booking_id: "whiskey", waiting_number: 2 }, { booking_id: "tequila", waiting_number: 2 }], error: null });
    const numbers = await fetchGroomingWaitingNumbers("tenant", new Date(2026, 11, 9));
    expect(rpc).toHaveBeenCalledWith("grooming_numbers_for_day", { p_tenant: "tenant", p_day: "2026-12-09" });
    expect(numbers.get("whiskey")).toBe(2);
    expect(numbers.get("tequila")).toBe(2);
  });
  it("fails rather than inventing numbers if persistence is unavailable", async () => {
    rpc.mockResolvedValueOnce({ data: null, error: new Error("Unable to save numbers") });
    await expect(fetchGroomingWaitingNumbers("tenant", new Date(2026, 11, 9))).rejects.toThrow("Unable to save numbers");
  });
});