import { useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { format, parseISO } from "date-fns";
import { Upload, RefreshCw, CheckCircle2, Loader2, X } from "lucide-react";
import { toast } from "sonner";
import { fmtZar } from "../status";
import { useCan } from "@/components/auth/Can";
import { pdfToLines } from "./pdfText";
import { parseStatementLines } from "./statementParser";
import { parseYocoCsv } from "./yocoParser";
import { sessionLines } from "./session";
import { useBankLines, useImportStatement, useRecordMatched, useRematch, useSetLine, findInvoiceByNumber, type BankLine } from "./queries";
import { MultiInvoiceMatchDialog } from "./MultiInvoiceMatchDialog";

const STATUSES: { code: string; label: string; tone: string }[] = [
  { code: "matched", label: "Ready to record", tone: "bg-sk-green-soft text-sk-green" },
  { code: "needs_manual", label: "Needs manual check", tone: "bg-sk-orange-soft text-sk-orange" },
  { code: "already_recorded", label: "Already recorded", tone: "bg-muted text-muted-foreground" },
  { code: "merchant_payout", label: "Card machine payout", tone: "bg-sk-turquoise-soft text-sk-turquoise-dark" },
  { code: "reconciled", label: "Recorded", tone: "bg-sk-green-soft text-sk-green" },
  { code: "ignored", label: "Ignored", tone: "bg-muted text-muted-foreground" },
];
const statusOf = (c: string) => STATUSES.find((s) => s.code === c) ?? STATUSES[1];

export function BankReconTab({ tenantId }: { tenantId: string }) {
  const canRecord = useCan("payments.create");
  const [params, setParams] = useSearchParams();
  const filter = params.get("recon") ?? "needs_manual";
  const fileRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [session, setSession] = useState<{ name: string; hashes: string[]; skipped?: number } | null>(null);
  const linesQ = useBankLines(tenantId, session?.hashes ?? null);
  const importM = useImportStatement(tenantId);
  const rematch = useRematch(tenantId);
  const record = useRecordMatched(tenantId);
  const lines = sessionLines(linesQ.data ?? [], session?.hashes ?? null);
  const working = !!busy || rematch.isPending || record.isPending || importM.isPending;

  const counts = useMemo(() => {
    const c: Record<string, { n: number; total: number }> = {};
    for (const l of lines) { c[l.status] ??= { n: 0, total: 0 }; c[l.status].n++; c[l.status].total += Number(l.amount); }
    return c;
  }, [lines]);
  const shown = lines.filter((l) => filter === "all" || l.status === filter);
  const matched = lines.filter((l) => l.status === "matched");
  const autoPct = lines.length ? Math.round((100 * (lines.length - (counts.needs_manual?.n ?? 0))) / lines.length) : 0;

  async function onFiles(files: FileList | null) {
    if (!files?.length) return;
    const f = files[0];
    setSession({ name: f.name, hashes: [] });
    setParams({ tab: "bank-recon", recon: "all" });
    try {
      setBusy(`Reading ${f.name}…`);
      const yoco = /\.csv$/i.test(f.name) ? parseYocoCsv(await f.text()) : null;
      const txns = yoco ? yoco.txns : parseStatementLines(await pdfToLines(f));
      if (!txns.length) throw new Error(yoco ? "No approved incoming payments found in this Yoco report." : `No incoming payments found in ${f.name}. Please upload an FNB statement PDF or Yoco CSV.`);
      setBusy(`Matching ${txns.length} payments from ${f.name}…`);
      const hashes = await importM.mutateAsync({ name: f.name.replace(/\.(pdf|csv)$/i, ""), txns });
      setSession({ name: f.name, hashes, skipped: yoco?.skipped });
      toast.success("Statement imported successfully");
    } catch (e: any) {
      toast.error(e?.message ?? "Could not import statement");
    } finally {
      setBusy(null);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  function clearSession() {
    setSession({ name: "", hashes: [] });
    setParams({ tab: "bank-recon", recon: "all" });
    if (fileRef.current) fileRef.current.value = "";
    importM.reset();
    rematch.reset();
    record.reset();
    toast.success("Session cleared successfully");
  }

  async function recordAll() {
    setBusy(`Recording ${matched.length} payments…`);
    try {
      const n = await record.mutateAsync(matched);
      toast.success(`${n} payments recorded successfully`);
    } catch (e: any) { toast.error(e?.message ?? "Could not record payments"); }
    finally { setBusy(null); }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3 rounded-xl border bg-card p-4">
        <div className="mr-auto">
          <h2 className="font-semibold">Bank statement reconciliation</h2>
          <p className="text-sm text-muted-foreground">Upload an FNB statement PDF or Yoco Transactions CSV. Yoco reports match SK numbers and exact gross amounts, checking same-day card payments first. Draft invoices, tips and uncertain matches wait for manual review. Importing does not record payments.</p>
        </div>
        <input ref={fileRef} aria-label="Bank statement PDF or Yoco CSV" type="file" accept=".pdf,.csv,application/pdf,text/csv" hidden onChange={(e) => onFiles(e.target.files)} />
        {canRecord && <button disabled={working} onClick={() => fileRef.current?.click()} className="inline-flex h-10 items-center gap-2 rounded-lg border px-3 text-sm font-semibold hover:bg-muted disabled:opacity-50"><Upload className="h-4 w-4" /> Upload statement</button>}
        <button disabled={working} onClick={clearSession} className="inline-flex h-10 items-center gap-2 rounded-lg border px-3 text-sm font-semibold hover:bg-muted disabled:opacity-50"><X className="h-4 w-4" /> Clear session</button>
        {canRecord && <button disabled={working || !lines.length} onClick={() => rematch.mutateAsync(session?.hashes ?? null).then(() => toast.success("Matching refreshed successfully"), (e) => toast.error(e.message))} className="inline-flex h-10 items-center gap-2 rounded-lg border px-3 text-sm font-semibold hover:bg-muted disabled:opacity-50"><RefreshCw className="h-4 w-4" /> Re-check</button>}
        {canRecord && <button disabled={working || !matched.length} onClick={recordAll} className="inline-flex h-10 items-center gap-2 rounded-lg bg-sk-coral px-3 text-sm font-semibold text-white hover:bg-sk-coral-dark disabled:opacity-50"><CheckCircle2 className="h-4 w-4" /> Record {matched.length} matched payments</button>}
      </div>
      <p className="text-sm text-muted-foreground">{session?.name ? `Current statement: ${session.name}.` : session ? "Session cleared. Upload the next statement to start a fresh check." : "Upload a statement to start a fresh reconciliation."} Only this upload appears here. Earlier statements never carry over; recorded payments are kept to prevent duplicates.</p>
      {session?.skipped !== undefined && <p className="text-sm text-muted-foreground">Yoco report: {lines.length} approved incoming transactions · {session.skipped} non-approved, non-positive or duplicate rows skipped. Amounts are before Yoco fees; merchant payouts remain separate.</p>}
      {busy && <div className="flex items-center gap-2 rounded-lg border bg-muted/50 p-3 text-sm"><Loader2 className="h-4 w-4 animate-spin" /> {busy}</div>}

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4 xl:grid-cols-7">
        <button onClick={() => setParams({ tab: "bank-recon", recon: "all" })} className={`rounded-xl border bg-card p-3 text-left ${filter === "all" ? "ring-2 ring-sk-coral" : ""}`}>
          <div className="text-xs text-muted-foreground">All incoming · {autoPct}% automatic</div>
          <div className="text-lg font-semibold">{lines.length}</div>
        </button>
        {STATUSES.map((s) => (
          <button key={s.code} onClick={() => setParams({ tab: "bank-recon", recon: s.code })} className={`rounded-xl border bg-card p-3 text-left ${filter === s.code ? "ring-2 ring-sk-coral" : ""}`}>
            <div className="text-xs text-muted-foreground">{s.label}</div>
            <div className="text-lg font-semibold">{counts[s.code]?.n ?? 0}</div>
            <div className="text-xs tabular-nums text-muted-foreground">{fmtZar(counts[s.code]?.total ?? 0)}</div>
          </button>
        ))}
      </div>

      <div className="overflow-x-auto rounded-xl border bg-card">
        {linesQ.isError && <p role="alert" className="p-4 text-sm text-destructive">Could not load the current statement. <button onClick={() => linesQ.refetch()} className="underline">Retry</button></p>}
        <table className="w-full text-sm">
          <thead className="border-b bg-muted/40 text-left text-xs uppercase text-muted-foreground">
            <tr><th className="px-4 py-2">Date</th><th className="px-4 py-2">Bank description</th><th className="px-4 py-2 text-right">Amount</th><th className="px-4 py-2">Status</th><th className="px-4 py-2">Invoice / customer</th><th className="px-4 py-2" /></tr>
          </thead>
          <tbody>
            {linesQ.isLoading && <tr><td colSpan={6} className="px-4 py-6 text-center text-muted-foreground">Loading…</td></tr>}
            {!linesQ.isLoading && !shown.length && <tr><td colSpan={6} className="px-4 py-6 text-center text-muted-foreground">{lines.length ? "Nothing in this group." : "Upload a bank statement to get started."}</td></tr>}
            {shown.map((l) => <LineRow key={l.id} line={l} tenantId={tenantId} canEdit={canRecord} />)}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function LineRow({ line, tenantId, canEdit }: { line: BankLine; tenantId: string; canEdit: boolean }) {
  const setLine = useSetLine(tenantId);
  const [inv, setInv] = useState("");
  const [splitOpen, setSplitOpen] = useState(false);
  const s = statusOf(line.status);
  const editable = canEdit && !["reconciled"].includes(line.status);
  const splitAllocations = line.payment?.payment_allocations ?? [];

  async function matchTo() {
    const found = await findInvoiceByNumber(tenantId, inv);
    if (!found) { toast.error("No single invoice found with that number"); return; }
    await setLine.mutateAsync({ id: line.id, patch: { status: "matched", invoice_id: found.id, customer_id: found.customer_id, match_reason: "Matched manually" } });
    setInv("");
    toast.success("Payment matched successfully");
  }

  return (
    <>
      <tr className="border-b last:border-0 align-top">
        <td className="whitespace-nowrap px-4 py-2">{format(parseISO(line.txn_date), "dd MMM yyyy")}{line.source === "yoco" && <div className="text-xs text-muted-foreground">Yoco{line.transaction_time ? ` · ${line.transaction_time}` : ""}</div>}</td>
        <td className="px-4 py-2">{line.description}<div className="text-xs text-muted-foreground">{line.match_reason}</div></td>
        <td className="px-4 py-2 text-right font-semibold tabular-nums">{fmtZar(Number(line.amount))}</td>
        <td className="px-4 py-2"><span className={`rounded-full px-2 py-0.5 text-xs font-medium ${s.tone}`}>{s.label}</span></td>
        <td className="px-4 py-2">
          {splitAllocations.length ? (
            <div>
              <div className="font-medium">Split across {splitAllocations.length} invoices</div>
              {splitAllocations.map((allocation, index) => <div key={`${allocation.invoice?.invoice_number}-${index}`} className="text-xs text-muted-foreground">{allocation.invoice?.invoice_number} · {fmtZar(Number(allocation.amount))}</div>)}
            </div>
          ) : line.invoice ? <><div className="font-medium">{line.invoice.invoice_number}</div><div className="text-xs text-muted-foreground">{line.invoice.customer?.full_name} · balance {fmtZar(Number(line.invoice.balance_due))}</div></>
            : line.customer ? <div className="text-xs text-muted-foreground">{line.status === "reconciled" ? "Customer" : "Possible"}: {line.customer.full_name} {line.customer.customer_number}</div> : <span className="text-xs text-muted-foreground">—</span>}
        </td>
        <td className="px-4 py-2">
          {editable && (
            <div className="flex items-center justify-end gap-2">
              {(line.status === "needs_manual" || line.status === "matched") && (
                <>
                  <button onClick={() => setSplitOpen(true)} className="h-8 whitespace-nowrap rounded-md border px-2 text-xs font-semibold hover:bg-muted">Split / Multi</button>
                  <form onSubmit={(e) => { e.preventDefault(); matchTo(); }} className="flex gap-1">
                    <input value={inv} onChange={(e) => setInv(e.target.value)} placeholder="Invoice no." aria-label="Invoice number" className="h-8 w-28 rounded-md border bg-background px-2 text-xs" />
                    <button disabled={!inv.trim()} className="h-8 rounded-md border px-2 text-xs font-semibold hover:bg-muted disabled:opacity-50">Match</button>
                  </form>
                </>
              )}
              {line.status === "ignored"
                ? <button onClick={() => setLine.mutate({ id: line.id, patch: { status: "needs_manual", match_reason: "Restored for review" } })} className="h-8 rounded-md border px-2 text-xs hover:bg-muted">Restore</button>
                : <button onClick={() => setLine.mutate({ id: line.id, patch: { status: "ignored", invoice_id: null } })} className="h-8 rounded-md border px-2 text-xs hover:bg-muted">Ignore</button>}
            </div>
          )}
        </td>
      </tr>
      {splitOpen && <MultiInvoiceMatchDialog tenantId={tenantId} line={line} onClose={() => setSplitOpen(false)} />}
    </>
  );
}
