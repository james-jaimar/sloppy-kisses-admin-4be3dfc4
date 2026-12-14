import { cleanup, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, expect, it, vi } from "vitest";
import { PaymentFlagsProvider } from "@/features/shared/payments/paymentFlags";
import { VanTimeline } from "./VanTimeline";
import type { VanStop } from "./queries";

const { invoices } = vi.hoisted(() => ({ invoices: vi.fn() }));
vi.mock("@/features/shared/payments/deskInvoiceQueries", () => ({ useDeskBookingInvoices: invoices }));
vi.mock("@/lib/tenant/TenantContext", () => ({ useCurrentUser: () => ({ currentTenant: { id: "tenant" }, hasPermission: () => true }) }));
vi.mock("@/features/bookings/statusMeta", () => ({ BookingStatusChip: () => null }));
vi.mock("@/features/bookings/AddressGate", () => ({ AddressGateChip: () => null }));
vi.mock("@/features/daycare/StayPlayBadge", () => ({ StayPlayChip: () => null }));
afterEach(cleanup);
const stop = { id: "b", booking_number: "BK001", status: "confirmed", start_at: "2026-12-15T08:00:00+02:00", end_at: null,
  customer: { id: "c", full_name: "Family One" }, pets: [{ id: "p", name: "Blu" }], package: null } as VanStop;

it.each([
  ["paid", 0, "2099-12-15", "Paid"],
  ["sent", 555, "2099-12-15", "Unpaid"],
  ["sent", 555, "2020-12-15", "Overdue"],
  ["draft", 555, "2099-12-15", "Not invoiced"],
])("shows the existing invoice state explicitly on van cards: %s %s %s", (status, balance, due_date, label) => {
  invoices.mockReturnValue({ data: { b: [{ id: "i", status, balance_due: balance, due_date }] }, isLoading: false, isError: false });
  render(<MemoryRouter><PaymentFlagsProvider bookingIds={["b"]}><VanTimeline stops={[stop]} minGap={15} maxGap={90} /></PaymentFlagsProvider></MemoryRouter>);
  expect(screen.getByText(label, { exact: true })).toBeVisible();
});
it("does not call an unreadable invoice paid", () => {
  invoices.mockReturnValue({ isLoading: false, isError: true });
  render(<MemoryRouter><PaymentFlagsProvider bookingIds={["b"]}><VanTimeline stops={[stop]} minGap={15} maxGap={90} /></PaymentFlagsProvider></MemoryRouter>);
  expect(screen.getByText("Balances unavailable")).toBeVisible();
  expect(screen.queryByText("Paid", { exact: true })).not.toBeInTheDocument();
});