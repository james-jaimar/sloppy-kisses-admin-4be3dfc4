import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { RecordPrepaymentDialog } from "./RecordPrepaymentDialog";

const state = vi.hoisted(() => ({ mutate: vi.fn() }));
vi.mock("@/features/invoices/queries", () => ({
  usePaymentMethods: () => ({ data: [{ code: "eft", label: "EFT" }, { code: "cash", label: "Cash" }], isError: false, isLoading: false }),
}));
vi.mock("./queries", () => ({ useRecordCustomerPrepayment: () => ({ mutateAsync: state.mutate, isPending: false }) }));
vi.mock("sonner", () => ({ toast: { error: vi.fn(), success: vi.fn() } }));

describe("record payment in advance", () => {
  beforeEach(() => { cleanup(); state.mutate.mockReset(); state.mutate.mockResolvedValue({ payment_id: "p", balance: 2000 }); });
  const open = (onClose = vi.fn()) => { render(<RecordPrepaymentDialog tenantId="tenant" customerId="customer" onClose={onClose} />); return onClose; };

  it("records the amount, method and reference against the customer", async () => {
    const onClose = open();
    fireEvent.change(screen.getByLabelText("Amount received (ZAR)"), { target: { value: "2000" } });
    fireEvent.click(screen.getByRole("radio", { name: "Cash" }));
    fireEvent.change(screen.getByLabelText("Reference (optional)"), { target: { value: " SK01234 " } });
    fireEvent.click(screen.getByRole("button", { name: "Record payment" }));
    await waitFor(() => expect(state.mutate).toHaveBeenCalledWith(expect.objectContaining({
      customer_id: "customer", amount: 2000, method: "cash", reference: "SK01234",
    })));
    await waitFor(() => expect(onClose).toHaveBeenCalled());
  });

  it("does not record without an amount", () => {
    open();
    fireEvent.click(screen.getByRole("button", { name: "Record payment" }));
    expect(state.mutate).not.toHaveBeenCalled();
  });
});
