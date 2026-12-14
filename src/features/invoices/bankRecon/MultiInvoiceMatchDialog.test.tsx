import { beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MultiInvoiceMatchDialog } from "./MultiInvoiceMatchDialog";
import type { BankLine } from "./queries";

const mocks = vi.hoisted(() => ({ record: vi.fn(), close: vi.fn() }));
vi.mock("@/components/customers/CustomerCombobox", () => ({
  CustomerCombobox: ({ value }: { value: string | null }) => <div>Customer: {value}</div>,
}));
vi.mock("../queries", () => ({
  useCustomerOpenInvoices: () => ({
    data: [
      { id: "one", invoice_number: "INV-10001", balance_due: 400, due_date: "2026-12-01" },
      { id: "two", invoice_number: "INV-10002", balance_due: 300, due_date: "2026-12-05" },
      { id: "three", invoice_number: "INV-10003", balance_due: 300, due_date: "2026-12-10" },
    ],
    isLoading: false, isFetching: false, isError: false, refetch: vi.fn(),
  }),
}));
vi.mock("./queries", () => ({
  useRecordBankSplit: () => ({ mutateAsync: mocks.record, isPending: false }),
  useCustomerPaidInvoices: () => ({
    data: [{ id: "paid", invoice_number: "INV-09999", total: 555, balance_due: 0, issue_date: "2026-10-01" }],
    isLoading: false,
  }),
}));

const line = {
  id: "line", txn_date: "2026-12-12", description: "FNB App Payment From Customer", amount: 1000,
  status: "needs_manual", match_reason: null, line_hash: "hash", statement_name: "December",
  invoice_id: null, customer_id: "customer", payment_id: null, invoice: null,
  customer: { full_name: "Test Customer", customer_number: "SK00001" },
} as BankLine;

beforeEach(() => {
  cleanup();
  vi.clearAllMocks();
  mocks.record.mockResolvedValue({ payment_id: "payment" });
});

describe("multi-invoice bank matching", () => {
  it("auto-fills R1,000 oldest first and records one shared bank payment", async () => {
    render(<MultiInvoiceMatchDialog tenantId="tenant" line={line} onClose={mocks.close} />);
    fireEvent.click(screen.getByRole("button", { name: "Auto-fill oldest first" }));
    expect(screen.getByLabelText("Amount for INV-10001")).toHaveValue(400);
    expect(screen.getByLabelText("Amount for INV-10002")).toHaveValue(300);
    expect(screen.getByLabelText("Amount for INV-10003")).toHaveValue(300);
    fireEvent.click(screen.getByRole("button", { name: "Record & reconcile" }));
    await waitFor(() => expect(mocks.record).toHaveBeenCalledWith({
      lineId: "line", customerId: "customer",
      allocations: [
        { invoice_id: "one", amount: 400 }, { invoice_id: "two", amount: 300 }, { invoice_id: "three", amount: 300 },
      ],
      settled: [],
    }));
    expect(mocks.close).toHaveBeenCalled();
  });

  it("blocks an allocation that exceeds an invoice balance", () => {
    render(<MultiInvoiceMatchDialog tenantId="tenant" line={line} onClose={mocks.close} />);
    fireEvent.change(screen.getByLabelText("Amount for INV-10001"), { target: { value: "401" } });
    expect(screen.getByRole("button", { name: "Record & reconcile" })).toBeDisabled();
    expect(screen.getByRole("alert")).toHaveTextContent("INV-10001");
    expect(mocks.record).not.toHaveBeenCalled();
  });

  it("records only the open part when the rest was already settled on a paid invoice and in Xero", async () => {
    render(<MultiInvoiceMatchDialog tenantId="tenant" line={line} onClose={mocks.close} />);
    fireEvent.change(screen.getByLabelText("Amount for INV-10001"), { target: { value: "400" } });
    fireEvent.click(screen.getByRole("button", { name: /Already settled portions/ }));
    fireEvent.change(screen.getByLabelText("Settled amount for INV-09999"), { target: { value: "500" } });
    fireEvent.change(screen.getByLabelText("Other settled amount"), { target: { value: "100" } });
    expect(screen.getByRole("button", { name: "Record & reconcile" })).toBeDisabled();
    fireEvent.change(screen.getByLabelText("Other settled note"), { target: { value: "Old Xero invoice" } });
    fireEvent.click(screen.getByRole("button", { name: "Record & reconcile" }));
    await waitFor(() => expect(mocks.record).toHaveBeenCalledWith({
      lineId: "line", customerId: "customer",
      allocations: [{ invoice_id: "one", amount: 400 }],
      settled: [{ invoice_id: "paid", amount: 500 }, { invoice_id: null, note: "Old Xero invoice", amount: 100 }],
    }));
  });
});
