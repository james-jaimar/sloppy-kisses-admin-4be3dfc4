import { useState } from "react";
import { createPortal } from "react-dom";
import { toast } from "sonner";
import { X, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { usePaymentMethods } from "@/features/invoices/queries";
import { fmtZar } from "@/features/invoices/status";
import { useRecordCustomerPrepayment } from "./queries";
import { prepaymentError, todayInJohannesburg } from "./prepayment";

export function RecordPrepaymentDialog({
  tenantId, customerId, onClose,
}: { tenantId: string; customerId: string; onClose: () => void }) {
  const methodsQ = usePaymentMethods(tenantId, { activeOnly: true });
  const record = useRecordCustomerPrepayment(tenantId);
  const today = todayInJohannesburg();
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState("eft");
  const [date, setDate] = useState(today);
  const [reference, setReference] = useState("");
  const [notes, setNotes] = useState("");

  const methods = methodsQ.data ?? [];
  const problem = prepaymentError({ amount, method, date, today, activeMethods: methods.map((m) => m.code) });

  async function submit() {
    if (record.isPending) return;
    if (problem) { toast.error(problem); return; }
    try {
      const result = await record.mutateAsync({
        customer_id: customerId, amount: Number(amount), method,
        reference: reference.trim() || null, paid_on: date, notes: notes.trim() || null,
      });
      toast.success(`Payment recorded — credit is now ${fmtZar(result.balance)}`);
      onClose();
    } catch (e: any) { toast.error(e?.message ?? "Could not record the payment"); }
  }

  return createPortal(
    <div className="fixed inset-0 z-[80] grid place-items-center bg-black/40 p-4">
      <div role="dialog" aria-modal="true" aria-labelledby="prepayment-title"
        className="flex max-h-[90vh] w-full max-w-lg flex-col rounded-2xl bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-border px-5 py-4">
          <div>
            <h2 id="prepayment-title" className="text-lg font-semibold">Record payment in advance</h2>
            <p className="text-sm text-muted-foreground">The money is kept as credit and used on the customer's next invoices.</p>
          </div>
          <Button variant="ghost" aria-label="Close" onClick={onClose} className="grid h-8 w-8 place-items-center rounded-lg hover:bg-muted"><X className="h-4 w-4" /></Button>
        </div>
        <div className="space-y-4 overflow-y-auto p-5">
          {methodsQ.isError && <p className="text-sm text-destructive">Payment methods unavailable. <Button variant="link" onClick={() => methodsQ.refetch()}>Retry</Button></p>}
          <Field label="Amount received (ZAR)">
            <input type="number" inputMode="decimal" step="0.01" min={0} value={amount} autoFocus
              onChange={(e) => setAmount(e.target.value)}
              className="h-10 w-full rounded-lg border border-border bg-white px-3 text-sm tabular-nums" />
          </Field>
          <div>
            <div className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Method</div>
            <div role="radiogroup" aria-label="Payment method" className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {methods.map((m) => (
                <Button key={m.code} type="button" role="radio" aria-checked={method === m.code}
                  variant={method === m.code ? "default" : "outline"} onClick={() => setMethod(m.code)}
                  className="h-11 rounded-lg text-sm font-semibold">
                  {m.code === "yoko" ? "Yoco card" : m.label}
                </Button>
              ))}
            </div>
          </div>
          <Field label="Date received">
            <input type="date" value={date} max={today} onChange={(e) => setDate(e.target.value)}
              className="h-10 w-full rounded-lg border border-border bg-white px-3 text-sm" />
          </Field>
          <Field label="Reference (optional)">
            <input value={reference} onChange={(e) => setReference(e.target.value)}
              className="h-10 w-full rounded-lg border border-border bg-white px-3 text-sm" />
          </Field>
          <Field label="Notes (optional)">
            <textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)}
              className="w-full rounded-lg border border-border bg-white px-3 py-2 text-sm" />
          </Field>
          <p className="text-xs text-muted-foreground">
            Invoices that are already unpaid are not settled by this. Open the invoice and use Apply credit, or record the payment on the invoice itself.
          </p>
        </div>
        <div className="flex items-center justify-end gap-2 border-t border-border px-5 py-4">
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={submit} disabled={record.isPending || methodsQ.isLoading || methodsQ.isError}>
            {record.isPending && <Loader2 className="h-4 w-4 animate-spin" />} Record payment
          </Button>
        </div>
      </div>
    </div>, document.body,
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <div className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">{label}</div>
      {children}
    </label>
  );
}
