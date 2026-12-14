import { cleanup, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import { VanTimeline } from "./VanTimeline";
import type { VanStop } from "./queries";

vi.mock("@/features/bookings/statusMeta", () => ({ BookingStatusChip: () => null }));
vi.mock("@/features/shared/payments/paymentFlags", () => ({ PaymentChip: () => null, usePaymentFlag: () => undefined }));
vi.mock("@/features/daycare/StayPlayBadge", () => ({ StayPlayChip: () => null }));

const stop: VanStop = {
  id: "booking-1",
  booking_number: "BK00955",
  status: "confirmed",
  service_type: "grooming_mobile",
  start_at: "2026-12-14T08:30:00+02:00",
  end_at: "2026-12-14T09:00:00+02:00",
  resource_id: "van-1",
  resource: { id: "van-1", name: "Van 1" },
  customer: { id: "customer-1", full_name: "Nikita Mcmurdo", mobile: null, suburb: null },
  service_address_id: "address-1",
  service_place_id: "place-1",
  service_suburb: "Petervale",
  pets: [{ id: "pet-1", name: "Yorkie #1", species: "dog", breed: "Yorkshire Terrier" }],
  package: null,
};

afterEach(cleanup);

describe("VanTimeline address display", () => {
  it("uses the service suburb saved on the booking instead of the customer profile", () => {
    render(<MemoryRouter><VanTimeline stops={[stop]} minGap={15} maxGap={60} /></MemoryRouter>);
    expect(screen.getByText("Petervale")).toBeVisible();
  });
});
