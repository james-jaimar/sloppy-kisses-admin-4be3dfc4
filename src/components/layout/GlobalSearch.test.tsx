import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { GlobalSearch } from "./GlobalSearch";
import type { GlobalSearchHit } from "@/lib/search/useGlobalSearch";

const mocks = vi.hoisted(() => ({
  search: vi.fn(),
  navigate: vi.fn(),
  peek: vi.fn(),
}));

vi.mock("@/lib/search/useGlobalSearch", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/search/useGlobalSearch")>();
  return { ...actual, useGlobalSearch: mocks.search };
});

vi.mock("@/lib/tenant/TenantContext", () => ({
  useCurrentUser: () => ({ currentTenant: { id: "tenant-1" }, hasPermission: () => true }),
}));

vi.mock("@/features/bookings/BookingPeek", () => ({
  useBookingPeekClick: () => mocks.peek,
}));

vi.mock("react-router-dom", async (importOriginal) => {
  const actual = await importOriginal<typeof import("react-router-dom")>();
  return { ...actual, useNavigate: () => mocks.navigate };
});

const hits: GlobalSearchHit[] = [
  {
    group: "bookings",
    id: "booking-1",
    title: "BK00001",
    subtitle: "18 Dec 2026 · Grooming · Customer One",
    to: "/admin/bookings/booking-1",
  },
  {
    group: "customers",
    id: "customer-1",
    title: "Customer One",
    subtitle: "SK00001",
    to: "/admin/customers/customer-1",
  },
];

describe("GlobalSearch", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    mocks.search.mockReturnValue({ data: hits, isFetching: false, isError: false, refetch: vi.fn() });
    mocks.peek.mockImplementation(() => (event: MouseEvent) => event.preventDefault());
  });

  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
    vi.useRealTimers();
  });

  it("submits the current text immediately on Enter without opening the first result", () => {
    render(<MemoryRouter><GlobalSearch /></MemoryRouter>);
    const input = screen.getByPlaceholderText("Search customers, pets, bookings, invoices…");

    fireEvent.change(input, { target: { value: "sav" } });
    fireEvent.keyDown(input, { key: "Enter" });

    const submittedCalls = mocks.search.mock.calls.filter(([, query]) => query === "sav");
    expect(submittedCalls.length).toBeGreaterThan(0);
    expect(mocks.peek).not.toHaveBeenCalled();
    expect(mocks.navigate).not.toHaveBeenCalled();
    expect(input).toHaveValue("sav");
    expect(screen.getByRole("link", { name: /BK00001/ })).toBeVisible();

    act(() => vi.advanceTimersByTime(250));
    expect(mocks.search.mock.calls.filter(([, query]) => query === "sav")).toHaveLength(submittedCalls.length);
  });

  it("still opens a result when it is deliberately clicked", () => {
    render(<MemoryRouter><GlobalSearch /></MemoryRouter>);
    const input = screen.getByPlaceholderText("Search customers, pets, bookings, invoices…");

    fireEvent.change(input, { target: { value: "sav" } });
    fireEvent.keyDown(input, { key: "Enter" });
    fireEvent.click(screen.getByRole("link", { name: /^Customer One/ }));

    expect(mocks.navigate).toHaveBeenCalledWith("/admin/customers/customer-1");
  });
});
