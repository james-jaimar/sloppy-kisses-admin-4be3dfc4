import { render, screen } from "@testing-library/react";
import { TakePaymentDialog } from "./TakePaymentDialog";

vi.mock("./queries", () => ({
  useCustomerOpenInvoices: () => ({
    data: [{ id: "invoice-one", invoice_number: "INV-1", balance_due: 250, status: "issued" }],
    isLoading: false,
    isFetching: true,
    isError: false,
  }),
}));
vi.mock("./RecordPaymentDialog", () => ({
  RecordPaymentDialog: () => <h2>Record payment</h2>,
}));
vi.mock("@/components/customers/CustomerCombobox", () => ({
  CustomerCombobox: () => <div>Customer picker</div>,
}));

describe("TakePaymentDialog", () => {
  it("keeps a single-invoice payment form open during background balance refreshes", () => {
    render(<TakePaymentDialog tenantId="tenant" presetCustomerId="customer" onClose={() => {}} />);
    expect(screen.getByRole("heading", { name: "Record payment" })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Take a payment" })).not.toBeInTheDocument();
  });
});
