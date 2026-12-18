import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { GroomingRunSheet } from "./GroomingRunSheet";

vi.mock("./queries", () => ({
  useGroomingSheet: () => ({ data: [
    { id: "second", customer_id: "c2", waiting_number: 2, start_at: "2026-12-18T06:00:00Z",
      groomer: "Station 1", customer_name: "Second family", pets: [{ id: "p2", name: "Second dog" }] },
    { id: "first", customer_id: "c1", waiting_number: 1, start_at: "2026-12-18T10:00:00Z",
      groomer: "Station 1", customer_name: "First family", pets: [{ id: "p1", name: "First dog" }] },
  ] }),
  usePetAlerts: () => ({ data: {} }),
  useGroomingBriefs: () => ({ data: {} }),
  fmtTime: () => "08:00",
}));
vi.mock("./GroomingJobCardsButton", () => ({ GroomingJobCardsButton: () => null }));
afterEach(cleanup);

it("lists grooming families top to bottom by waiting number rather than appointment time", () => {
  render(<GroomingRunSheet tenantId={null} day={new Date("2026-12-18T00:00:00")}
    dayLabel="18 Dec 2026" showPhone={false} />);
  const rows = within(screen.getByRole("table")).getAllByRole("row").slice(1);
  expect(rows.map(row => row.textContent)).toEqual([
    expect.stringContaining("First dog"), expect.stringContaining("Second dog"),
  ]);
});