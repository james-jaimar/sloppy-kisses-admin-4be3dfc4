import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import EnrolmentsPage from "./EnrolmentsPage";

const enrol = (id: string, customer: string, sk: string, pet: string, price: number, special: number | null = null) => ({
  id, tenant_id: "t", pet_id: `pet-${id}`, customer_id: customer, daycare_plan_id: "p", start_date: "2026-11-23", end_date: null,
  selected_days: ["mon"], active: true, notes: null, invoice_id: null, monthly_price_override: special,
  pet: { id: `pet-${id}`, name: pet, species: "dog", breed: null },
  customer: { id: customer, full_name: customer, customer_number: sk },
  plan: { id: "p", name: "1 day/week", price, days_per_week: 1 },
});

const rows = [
  enrol("1", "Brenda Van Zyl", "SK02676", "Slipper", 1100),
  enrol("2", "Brenda Van Zyl", "SK02676", "Tsala", 1100),
  enrol("3", "Brenda Van Zyl", "SK02676", "Rayne", 1100),
  enrol("4", "Zane Hartman", "SK04390", "Zara", 1100, 970),
  enrol("5", "Zane Hartman", "SK04390", "Juca", 1100, 873),
];

vi.mock("./queries", async (importOriginal) => ({
  ...(await importOriginal<typeof import("./queries")>()),
  useDaycareEnrolments: () => ({ data: rows, isLoading: false, isError: false }),
  useDaycareWorkflowSettings: () => ({ data: { extra_dog_discount_pct: 10 } }),
  useDeleteEnrolment: () => ({ mutateAsync: vi.fn(), isPending: false }),
}));
vi.mock("@/lib/tenant/TenantContext", () => ({ useCurrentTenant: () => ({ tenant: { id: "t" } }) }));
vi.mock("@/lib/permissions/permissions", () => ({ useHasPermission: () => true }));
vi.mock("@/components/layout/AppHeader", () => ({ AppHeader: () => null }));
vi.mock("@/components/ui/confirm-dialog", () => ({ useConfirm: () => vi.fn() }));
vi.mock("@/components/auth/Can", () => ({ Can: ({ children }: any) => children }));
vi.mock("./EnrolmentDrawer", () => ({ EnrolmentDrawer: () => null }));
vi.mock("./DaySwapDialog", () => ({ DaySwapDialog: () => null }));
vi.mock("@/features/quotes/NewQuoteDrawer", () => ({ NewQuoteDrawer: () => null }));
vi.mock("./DaycareBillingPage", () => ({ daycareTabs: () => [] }));
vi.mock("./useDaycarePaymentStatuses", () => ({
  useDaycarePaymentStatuses: () => ({
    "Brenda Van Zyl": { status: "paid", invoiceId: "inv-1", invoiceNumber: "INV-1", balanceDue: 0, dueDate: "2027-01-01", periodStart: "2027-01-01", invoiceCount: 1 },
    "Zane Hartman": { status: "overdue", invoiceId: "inv-2", invoiceNumber: "INV-2", balanceDue: 1843, dueDate: "2026-12-01", periodStart: "2026-12-01", invoiceCount: 1 },
  }),
}));
vi.mock("./DaycarePaymentChip", () => ({
  DaycarePaymentChip: ({ payment }: { payment?: { status: string } }) => <span>{payment?.status ?? "missing"}</span>,
}));

/** Amounts without the locale's separators: R1 843,00 and R1,843.00 both read R184300. */
const digits = (t?: string | null) => (t ?? "").replace(/[\s,.]/g, "");

afterEach(cleanup);
const show = () => render(<MemoryRouter><EnrolmentsPage /></MemoryRouter>);

describe("Daycare enrolments by household", () => {
  it("opens on one row per client with the family's monthly total", () => {
    show();
    const summary = screen.getByText(/2 households · 5 dogs/);
    expect(digits(summary.textContent)).toContain("R492300amonth");
    const brenda = screen.getByRole("link", { name: "Brenda Van Zyl" }).closest("tr")!;
    expect(within(brenda).getByText(/SK02676 · 3 dogs/)).toBeTruthy();
    expect(within(brenda).getAllByText("10% off")).toHaveLength(2);
    expect(within(brenda).getByText("paid")).toBeTruthy();
    const zane = screen.getByRole("link", { name: "Zane Hartman" }).closest("tr")!;
    expect(within(zane).getAllByText("Special price")).toHaveLength(2);
    expect(digits(zane.lastElementChild?.textContent)).toBe("R184300");
    expect(within(zane).getByText("overdue")).toBeTruthy();
  });

  it("switches to one row per dog", () => {
    show();
    fireEvent.click(screen.getByRole("button", { name: "By dog" }));
    expect(screen.getByText("Showing 5 of 5")).toBeTruthy();
    expect(screen.getAllByText("Daycare payment")).toHaveLength(1);
    expect(screen.getAllByText("paid")).toHaveLength(3);
    expect(screen.getAllByText("overdue")).toHaveLength(2);
    expect(screen.queryByLabelText("Search households")).toBeNull();
  });

  it("finds a household by dog name", () => {
    show();
    fireEvent.change(screen.getByLabelText("Search households"), { target: { value: "juca" } });
    expect(screen.queryByRole("link", { name: "Brenda Van Zyl" })).toBeNull();
    expect(screen.getByRole("link", { name: "Zane Hartman" })).toBeTruthy();
  });
});
