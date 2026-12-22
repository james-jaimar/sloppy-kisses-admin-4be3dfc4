import { beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";

const mocks = vi.hoisted(() => ({
  import: vi.fn(), rematch: vi.fn(), record: vi.fn(), reset: vi.fn(), read: vi.fn(),
}));
vi.mock("@/components/auth/Can", () => ({ useCan: () => true }));
vi.mock("./pdfText", () => ({ pdfToLines: mocks.read }));
vi.mock("./queries", () => {
  const row = (hash: string) => ({ id: hash, line_hash: hash, txn_date: "2026-11-01", description: `${hash} credit`, amount: 100, status: "matched", invoice_id: hash, customer_id: hash, invoice: null, customer: null });
  const mutation = (fn: any) => ({ mutateAsync: fn, isPending: false, reset: mocks.reset });
  return {
    useBankLines: () => ({ data: [row("2026-10-01|October|100.00|1000.00"), row("2026-11-01|November|100.00|1000.00")], isLoading: false }),
    useImportStatement: () => mutation(mocks.import), useRematch: () => mutation(mocks.rematch),
    useRecordMatched: () => mutation(mocks.record), useSetLine: () => mutation(vi.fn()), findInvoiceByNumber: vi.fn(),
  };
});
import { BankReconTab } from "./BankReconTab";

beforeEach(() => {
  cleanup();
  vi.clearAllMocks();
  mocks.read.mockImplementation(async (file: File) => file.name.includes("October")
    ? ["Statement Date : 31 October 2026", "01 Oct October 100.00 Cr 1,000.00 Cr"]
    : ["Statement Date : 30 November 2026", "01 Nov November 100.00 Cr 1,000.00 Cr"]);
  mocks.import.mockImplementation(async ({ txns }) => txns.map((t: any) => t.line_hash));
  mocks.rematch.mockResolvedValue(undefined);
  mocks.record.mockResolvedValue(1);
});

function mount() {
  render(<MemoryRouter initialEntries={["/admin/invoices?tab=bank-recon&recon=all"]}><BankReconTab tenantId="tenant" /></MemoryRouter>);
}
function upload(name: string) {
  fireEvent.change(screen.getByLabelText("Bank statement PDF or Yoco CSV"), { target: { files: [new File(["pdf"], name, { type: "application/pdf" })] } });
}

describe("bank reconciliation clear and fresh upload", () => {
  it("opens and reopens empty even when saved statements are available", async () => {
    const first = render(<MemoryRouter><BankReconTab tenantId="tenant" /></MemoryRouter>);
    expect(screen.queryByText(/October.*credit/)).not.toBeInTheDocument();
    expect(screen.queryByText(/November.*credit/)).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Re-check" })).toBeDisabled();
    upload("October.pdf");
    await waitFor(() => expect(screen.getByText(/October.*credit/)).toBeInTheDocument());
    first.unmount();
    mount();
    expect(screen.queryByText(/October.*credit/)).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Record 0 matched payments" })).toBeDisabled();
  });

  it("a failed replacement upload never restores earlier rows", async () => {
    mount();
    upload("October.pdf");
    await waitFor(() => expect(screen.getByText(/October.*credit/)).toBeInTheDocument());
    mocks.read.mockRejectedValueOnce(new Error("Unreadable PDF"));
    upload("Broken.pdf");
    await waitFor(() => expect(screen.getByRole("button", { name: "Clear session" })).toBeEnabled());
    expect(screen.queryByText(/October.*credit/)).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Record 0 matched payments" })).toBeDisabled();
  });

  it("imports approved Yoco CSV rows without invoking the PDF reader or recording payments", async () => {
    mount();
    const csv = "sep=,\nReceipt,Date,Time,Status,Total (incl. tax),Currency,Note,Items\n2026/12/037040,2026/12/12,13:08:12,Approved,445,ZAR,SKO1870,Custom Amount\n2026/12/037041,2026/12/12,13:09:00,Aborted,445,ZAR,SK01870,Custom Amount\n";
    const file = new File([csv], "Transactions.csv", { type: "text/csv" });
    Object.defineProperty(file, "text", { value: async () => csv });
    fireEvent.change(screen.getByLabelText("Bank statement PDF or Yoco CSV"), { target: { files: [file] } });
    await waitFor(() => expect(mocks.import).toHaveBeenCalledWith({ name: "Transactions", txns: [expect.objectContaining({ source: "yoco", source_receipt: "2026/12/037040", description: expect.stringContaining("SK01870"), amount: 445 })] }));
    await waitFor(() => expect(screen.getByText(/1 non-approved, non-positive or duplicate rows skipped/)).toBeInTheDocument());
    expect(mocks.read).not.toHaveBeenCalled();
    expect(mocks.record).not.toHaveBeenCalled();
  });

  it("clears the current rows and recording actions without posting any payments", async () => {
    mount();
    upload("October.pdf");
    await waitFor(() => expect(screen.getByText(/October.*credit/)).toBeInTheDocument());
    await waitFor(() => expect(screen.getByRole("button", { name: "Clear session" })).toBeEnabled());
    fireEvent.click(screen.getByRole("button", { name: "Clear session" }));
    expect(screen.queryByText(/October.*credit/)).not.toBeInTheDocument();
    expect(screen.queryByText(/November.*credit/)).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Record 0 matched payments" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Re-check" })).toBeDisabled();
    expect(mocks.record).not.toHaveBeenCalled();
    expect(mocks.import).toHaveBeenCalledOnce();
    expect(mocks.rematch).not.toHaveBeenCalled();
  });

  it("fresh-checks November alone after October and scopes re-check and recording to November", async () => {
    mount();
    upload("October.pdf");
    await waitFor(() => expect(screen.getByText(/October.*credit/)).toBeInTheDocument());
    await waitFor(() => expect(screen.getByRole("button", { name: "Clear session" })).toBeEnabled());
    expect(screen.queryByText(/November.*credit/)).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Clear session" }));
    upload("November.pdf");
    await waitFor(() => expect(screen.getByText(/November.*credit/)).toBeInTheDocument());
    expect(screen.queryByText(/October.*credit/)).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Re-check" }));
    await waitFor(() => expect(mocks.rematch).toHaveBeenCalledWith(["2026-11-01|November|100.00|1000.00"]));
    fireEvent.click(screen.getByRole("button", { name: "Record 1 matched payments" }));
    await waitFor(() => expect(mocks.record).toHaveBeenCalledWith([expect.objectContaining({ line_hash: "2026-11-01|November|100.00|1000.00" })]));
    await waitFor(() => expect(screen.getByRole("button", { name: "Clear session" })).toBeEnabled());
    upload("November.pdf");
    await waitFor(() => expect(mocks.import).toHaveBeenCalledTimes(3));
    await waitFor(() => expect(screen.getByRole("button", { name: "Clear session" })).toBeEnabled());
    expect(screen.getAllByText(/November.*credit/)).toHaveLength(1);
    expect(mocks.read).toHaveBeenCalledTimes(3);
  });
});