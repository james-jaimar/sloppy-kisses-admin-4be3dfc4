import { useMemo, useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { CustomerCombobox } from "@/components/customers/CustomerCombobox";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { fmtZar } from "../status";
import { useCustomerOpenInvoices } from "../queries";
import { useCustomerPaidInvoices, useRecordBankSplit, type BankLine } from "./queries";
import { allocateOldestFirst, splitAllocationError, type SettledPortion, type SplitAllocation } from "./splitAllocation";

interface Props {
  tenantId: string;
  line: BankLine;
  onClose: () => void;
}

export function MultiInvoiceMatchDialog({ tenantId, line, onClose }: Props) {
  const [customerId, setCustomerId] = useState<string | null>(line.customer_id);
  const [amounts, setAmounts] = useState<Record<string, string>>({});
  const [settledAmounts, setSettledAmounts] = useState<Record<string, string>>({});
  const [otherAmount, setOtherAmount] = useState("");
  const [otherNote, setOtherNote] = useState("");
  const [showSettled, setShowSettled] = useState(false);
  const invoicesQ = useCustomerOpenInvoices(tenantId, customerId);
  const paidQ = useCustomerPaidInvoices(tenantId, customerId);
  const paidInvoices = (paidQ.data ?? []).map((invoice) => ({ ...invoice, total: Number(invoice.total) }));
  const record = useRecordBankSplit(tenantId);
  const invoices = (invoicesQ.data ?? []) as any[];
  const bankAmount = Number(line.amount);

  const allocations = useMemo<SplitAllocation[]>(() => Object.entries(amounts)
    .map(([invoice_id, value]) => ({ invoice_id, amount: Number(value) || 0 }))
    .filter((allocation) => allocation.amount > 0), [amounts]);
  const settled = useMemo<SettledPortion[]>(() => {
    const rows: SettledPortion[] = Object.entries(settledAmounts)
      .map(([invoice_id, value]) => ({ invoice_id, amount: Number(value) || 0 }))
      .filter((portion) => portion.amount > 0);
    if (Number(otherAmount) > 0) rows.push({ invoice_id: null, note: otherNote.trim(), amount: Number(otherAmount) });
    return rows;
  }, [settledAmounts, otherAmount, otherNote]);
  const newPayment = allocations.reduce((sum, allocation) => sum + allocation.amount, 0);
  const settledTotal = settled.reduce((sum, portion) => sum + portion.amount, 0);
  const allocated = newPayment + settledTotal;
  const remainder = Math.round((bankAmount - allocated) * 100) / 100;
  const error = splitAllocationError(invoices, allocations, bankAmount, settled, paidInvoices);

  function autoFill() {
    const next = allocateOldestFirst(invoices, bankAmount);
    setAmounts(Object.fromEntries(invoices.map((invoice) => [invoice.id, next[invoice.id]?.toFixed(2) ?? ""])));
  }

  async function submit() {
    if (!customerId || error || record.isPending) return;
    try {
      await record.mutateAsync({ lineId: line.id, customerId, allocations, settled });
      toast.success("Split payment recorded successfully");
      onClose();
    } catch (cause: any) {
      toast.error(cause?.message ?? "Could not record split payment");
    }
  }

  return (
    <Dialog open onOpenChange={(open) => { if (!open && !record.isPending) onClose(); }}>
      <DialogContent className="flex max-h-[90vh] max-w-2xl flex-col overflow-hidden">
        <DialogHeader>
          <DialogTitle>Split {fmtZar(bankAmount)} across invoices</DialogTitle>
          <DialogDescription>
            {line.description} · {line.txn_date}. Allocate to open invoices, and mark any part already paid elsewhere as settled; settled parts never create a new payment.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 overflow-y-auto pr-1">
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-muted-foreground">Customer</label>
            <CustomerCombobox
              tenantId={tenantId}
              value={customerId}
              inline={!customerId}
              autoFocus={!customerId}
              allowCreate={false}
              initialCustomer={line.customer && customerId ? { id: customerId, ...line.customer, email: null, mobile: null } : null}
              placeholder="Name or SK number…"
              onChange={(id) => { setCustomerId(id); setAmounts({}); setSettledAmounts({}); }}
            />
          </div>

          {customerId && (
            <div className="rounded-xl border">
              <div className="flex items-center justify-between gap-3 border-b bg-muted/30 px-4 py-3">
                <div>
                  <div className="text-sm font-semibold">Outstanding invoices</div>
                  <div className="text-xs text-muted-foreground">Enter custom amounts or fill the oldest balances first.</div>
                </div>
                <Button type="button" variant="outline" size="sm" disabled={!invoices.length || record.isPending} onClick={autoFill}>
                  Auto-fill oldest first
                </Button>
              </div>
              <div className="max-h-80 divide-y overflow-y-auto">
                {invoicesQ.isLoading && <div className="flex items-center gap-2 p-4 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" /> Loading invoices…</div>}
                {invoicesQ.isError && <div className="p-4 text-sm text-destructive">Could not load invoices. <Button variant="link" onClick={() => invoicesQ.refetch()}>Retry</Button></div>}
                {!invoicesQ.isLoading && !invoicesQ.isError && !invoices.length && <p className="p-4 text-sm text-muted-foreground">This customer has no outstanding invoices.</p>}
                {invoices.map((invoice) => {
                  const balance = Number(invoice.balance_due);
                  const checked = Boolean(amounts[invoice.id]);
                  return (
                    <div key={invoice.id} className="flex items-center gap-3 px-4 py-3">
                      <input
                        type="checkbox"
                        aria-label={`Allocate ${invoice.invoice_number}`}
                        checked={checked}
                        disabled={record.isPending}
                        onChange={(event) => setAmounts((current) => ({
                          ...current,
                          [invoice.id]: event.target.checked ? Math.min(balance, Math.max(0, remainder)).toFixed(2) : "",
                        }))}
                        className="h-4 w-4 accent-sk-coral"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="text-sm font-medium">{invoice.invoice_number}</div>
                        <div className="text-xs text-muted-foreground">
                          Balance {fmtZar(balance)}{invoice.due_date ? ` · due ${invoice.due_date}` : ""}
                        </div>
                      </div>
                      <label className="sr-only" htmlFor={`allocation-${invoice.id}`}>Amount for {invoice.invoice_number}</label>
                      <input
                        id={`allocation-${invoice.id}`}
                        type="number"
                        min="0"
                        max={balance}
                        step="0.01"
                        placeholder="0.00"
                        value={amounts[invoice.id] ?? ""}
                        disabled={record.isPending}
                        onChange={(event) => setAmounts((current) => ({ ...current, [invoice.id]: event.target.value }))}
                        className="h-9 w-28 rounded-md border bg-background px-2 text-right text-sm tabular-nums"
                      />
                    </div>
                  );
                })}
              </div>
              <div className="border-t">
                <button
                  type="button"
                  className="flex w-full items-center justify-between px-4 py-3 text-left text-sm font-semibold hover:bg-muted/30"
                  aria-expanded={showSettled}
                  onClick={() => setShowSettled((open) => !open)}
                >
                  <span>Already settled portions{settledTotal > 0 ? ` · ${fmtZar(settledTotal)}` : ""}</span>
                  <span className="text-xs font-normal text-muted-foreground">{showSettled ? "Hide" : "Add paid invoices or an older/Xero payment"}</span>
                </button>
                {showSettled && (
                  <div className="divide-y border-t">
                    {paidQ.isLoading && <div className="flex items-center gap-2 p-4 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" /> Loading paid invoices…</div>}
                    {!paidQ.isLoading && !paidInvoices.length && <p className="px-4 py-3 text-sm text-muted-foreground">No paid invoices for this customer.</p>}
                    {paidInvoices.map((invoice) => (
                      <div key={invoice.id} className="flex items-center gap-3 px-4 py-3">
                        <input
                          type="checkbox"
                          aria-label={`Already settled ${invoice.invoice_number}`}
                          checked={Boolean(settledAmounts[invoice.id])}
                          disabled={record.isPending}
                          onChange={(event) => setSettledAmounts((current) => ({
                            ...current,
                            [invoice.id]: event.target.checked ? Math.min(invoice.total, Math.max(0, remainder)).toFixed(2) : "",
                          }))}
                          className="h-4 w-4 accent-sk-coral"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="text-sm font-medium">{invoice.invoice_number} <span className="text-xs font-normal text-sk-green">Paid</span></div>
                          <div className="text-xs text-muted-foreground">Total {fmtZar(invoice.total)}{invoice.issue_date ? ` · ${invoice.issue_date}` : ""}</div>
                        </div>
                        <label className="sr-only" htmlFor={`settled-${invoice.id}`}>Settled amount for {invoice.invoice_number}</label>
                        <input
                          id={`settled-${invoice.id}`}
                          type="number" min="0" step="0.01" placeholder="0.00"
                          value={settledAmounts[invoice.id] ?? ""}
                          disabled={record.isPending}
                          onChange={(event) => setSettledAmounts((current) => ({ ...current, [invoice.id]: event.target.value }))}
                          className="h-9 w-28 rounded-md border bg-background px-2 text-right text-sm tabular-nums"
                        />
                      </div>
                    ))}
                    <div className="flex items-center gap-3 px-4 py-3">
                      <label className="sr-only" htmlFor="settled-other-note">Other settled note</label>
                      <input
                        id="settled-other-note"
                        placeholder="Other settled (e.g. old invoice INV-66911 in Xero)"
                        value={otherNote}
                        disabled={record.isPending}
                        onChange={(event) => setOtherNote(event.target.value)}
                        className="h-9 min-w-0 flex-1 rounded-md border bg-background px-2 text-sm"
                      />
                      <label className="sr-only" htmlFor="settled-other-amount">Other settled amount</label>
                      <input
                        id="settled-other-amount"
                        type="number" min="0" step="0.01" placeholder="0.00"
                        value={otherAmount}
                        disabled={record.isPending}
                        onChange={(event) => setOtherAmount(event.target.value)}
                        className="h-9 w-28 rounded-md border bg-background px-2 text-right text-sm tabular-nums"
                      />
                    </div>
                  </div>
                )}
              </div>
              <div className="flex items-center justify-between border-t bg-muted/20 px-4 py-3 text-sm">
                <span>
                  Allocated {fmtZar(allocated)} of {fmtZar(bankAmount)}
                  {settledTotal > 0 && <span className="text-muted-foreground"> · new payment {fmtZar(newPayment)}, already settled {fmtZar(settledTotal)}</span>}
                </span>
                <span className={Math.abs(remainder) <= 0.005 ? "font-medium text-sk-green" : "font-medium text-sk-orange"}>
                  {Math.abs(remainder) <= 0.005 ? "Fully allocated" : `${fmtZar(Math.abs(remainder))} ${remainder > 0 ? "remaining" : "over-allocated"}`}
                </span>
              </div>
            </div>
          )}
          {customerId && (allocations.length > 0 || settled.length > 0) && error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        </div>

        <DialogFooter>
          <Button variant="outline" disabled={record.isPending} onClick={onClose}>Cancel</Button>
          <Button
            disabled={!customerId || Boolean(error) || invoicesQ.isFetching || invoicesQ.isError || record.isPending}
            onClick={submit}
            className="bg-sk-coral text-white hover:bg-sk-coral-dark"
          >
            {record.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Record &amp; reconcile
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
