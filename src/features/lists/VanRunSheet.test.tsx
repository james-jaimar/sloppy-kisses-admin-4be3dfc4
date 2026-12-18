import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { VanRunSheet } from "./VanRunSheet";

const { download, rows } = vi.hoisted(() => ({ download: vi.fn().mockResolvedValue(undefined), rows: Array.from({ length: 6 }, (_, i) => ({
  id: String(i), start_at: `2026-12-15T${String(6 + i).padStart(2, "0")}:00:00Z`, van: "Van 1", resource_id: "van-1",
  customer_id: i < 3 ? "family-1" : "family-2", service_address_id: "address-1", customer_name: i < 3 ? "Family One" : "Family Two",
  address: "12 Road", pets: [{ id: String(i), name: `Dog ${i + 1}` }],
})) }));
vi.mock("./queries", () => ({ useVanSheet: () => ({ data: rows }), usePetAlerts: () => ({ data: {} }), fmtTime: () => "08:00",
  useGroomingJobCardData: () => ({ data: { groups: [], options: [], instructions: {}, defaults: {} } }),
}));
vi.mock("./sheetPdf", async (original) => ({ ...await original<object>(), downloadSheetPdf: download }));
afterEach(cleanup);
it("exports the same two family stops shown on screen with all six dogs", async () => {
  render(<VanRunSheet tenantId={null} day={new Date("2026-12-15T00:00:00")} dayLabel="15 Dec 2026" showPhone={false} />);
  expect(screen.getByText(/· 2 stops/)).toBeVisible();
  expect(screen.getByRole("button", { name: /^Grooming job cards · Van 1$/ })).toBeEnabled();
  await act(async () => { fireEvent.click(screen.getByRole("button", { name: "Download PDF" })); });
  const section = download.mock.calls[0][0].sections[0];
  expect(section.counts).toContain("6 dogs · 2 stops");
  expect(section.rows.map((r: string[]) => r[0])).toEqual(["1", "", "", "2", "", ""]);
  expect(section.rows.map((r: string[]) => r[2])).toEqual(["Dog 1", "Dog 2", "Dog 3", "Dog 4", "Dog 5", "Dog 6"]);
});