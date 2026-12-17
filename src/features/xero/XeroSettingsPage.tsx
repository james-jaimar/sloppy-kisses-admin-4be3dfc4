import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { AlertTriangle, ArrowLeft, Loader2, RefreshCw, PlugZap, Users, FileText, ListChecks, Link2 } from "lucide-react";
import { toast } from "sonner";
import { AppHeader } from "@/components/layout/AppHeader";
import { Switch } from "@/components/ui/switch";
import { useCurrentTenant, useCurrentUser } from "@/lib/tenant/TenantContext";
import {
  useXeroSettings, useSaveXeroSettings, useXeroOrganisations, useXeroTest,
  useXeroPush, useXeroBackfillCounts, fetchBackfillIds, useXeroRunQueue, useXeroQueue,
  useXeroResetBilling,
  useXeroTaxRates, type XeroTaxRate,
  useXeroBankAccounts,
  useXeroAccounts,
} from "./queries";

const SERVICES: { key: string; label: string }[] = [
  { key: "daycare", label: "Daycare" },
  { key: "daycare_assessment", label: "Daycare assessment" },
  { key: "hotel_dog", label: "Hotel (dogs)" },
  { key: "hotel_cat", label: "Cattery" },
  { key: "grooming_inhouse", label: "Grooming (in-house)" },
  { key: "grooming_mobile", label: "Grooming (mobile)" },
  { key: "pickup_dropoff", label: "Pick-up / drop-off" },
];

const PAYMENT_METHODS = ["payfast", "eft", "cash", "card", "yoko", "other"];

const input = "h-10 w-full rounded-xl border border-border bg-white px-3 text-sm";
const label = "text-xs font-semibold uppercase tracking-wide text-muted-foreground";

export default function XeroSettingsPage() {
  const { tenant } = useCurrentTenant();
  const tenantId = tenant?.id ?? null;
  const { hasPermission, profile } = useCurrentUser();
  const canManage = profile?.user_type === "platform" || hasPermission("settings.xero.manage");

  const settingsQ = useXeroSettings(tenantId);
  const save = useSaveXeroSettings(tenantId);
  const orgs = useXeroOrganisations(tenantId);
  const test = useXeroTest(tenantId);
  const push = useXeroPush(tenantId);
  const runQueue = useXeroRunQueue(tenantId);
  const queueQ = useXeroQueue(tenantId);
  const taxRates = useXeroTaxRates(tenantId);
  const bankAccounts = useXeroBankAccounts(tenantId, !!settingsQ.data?.xero_tenant_id && !!settingsQ.data?.enabled);
  const allAccounts = useXeroAccounts(tenantId, !!settingsQ.data?.xero_tenant_id && !!settingsQ.data?.enabled);
  const revenueAccounts = useMemo(
    () => (allAccounts.data ?? []).filter((a) => a.accountClass === "REVENUE"),
    [allAccounts.data],
  );
  const creditAccounts = useMemo(
    () => (allAccounts.data ?? []).filter((a) => a.accountClass === "LIABILITY" && a.paymentsEnabled),
    [allAccounts.data],
  );

  const salesSelect = (value: string, onChange: (v: string) => void, emptyLabel: string) => (
    <select className={input} disabled={!canManage} value={value} onChange={(e) => onChange(e.target.value)}>
      <option value="">{emptyLabel}</option>
      {revenueAccounts.map((a) => (
        <option key={a.code} value={a.code}>{a.code} — {a.name}</option>
      ))}
      {value && !revenueAccounts.some((a) => a.code === value) && <option value={value}>{value}</option>}
    </select>
  );

  const [form, setForm] = useState<any>(null);
  const [orgList, setOrgList] = useState<Array<{ tenantId: string; tenantName: string }>>([]);
  const [fromDate, setFromDate] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth() - 1, 1).toISOString().slice(0, 10));
  const [progress, setProgress] = useState<string | null>(null);
  const [rateList, setRateList] = useState<XeroTaxRate[]>([]);
  const counts = useXeroBackfillCounts(tenantId, fromDate);

  useEffect(() => {
    if (settingsQ.data) setForm(settingsQ.data);
    else if (settingsQ.isFetched && !settingsQ.data) {
      setForm({
        enabled: false, auto_push: false, sync_payments: false, xero_tenant_id: null, xero_tenant_name: null,
        default_sales_account: "200", service_account_codes: {}, default_tax_type: "OUTPUT3",
        zero_rated_tax_type: "ZERORATED", line_amount_type: "Inclusive", payment_accounts: {},
      });
    }
  }, [settingsQ.data, settingsQ.isFetched]);

  const set = (patch: Record<string, unknown>) => setForm((f: any) => ({ ...f, ...patch }));

  async function onSave() {
    if (!canManage || !form) return;
    try {
      await save.mutateAsync({
        enabled: form.enabled, auto_push: form.auto_push, sync_payments: form.sync_payments === true,
        xero_tenant_id: form.xero_tenant_id, xero_tenant_name: form.xero_tenant_name,
        default_sales_account: form.default_sales_account || "200",
        service_account_codes: form.service_account_codes ?? {},
        default_tax_type: form.default_tax_type, zero_rated_tax_type: form.zero_rated_tax_type,
        line_amount_type: form.line_amount_type, payment_accounts: form.payment_accounts ?? {},
        credit_account: form.credit_account ? String(form.credit_account).trim() : null,
      });
      toast.success("Xero settings saved");
    } catch (e: any) { toast.error(e?.message ?? "Failed to save"); }
  }

  async function loadOrgs() {
    try {
      const list = await orgs.mutateAsync();
      setOrgList(list);
      if (!list.length) toast.error("No Xero organisations are visible to this connection.");
    } catch (e: any) { toast.error(e?.message ?? "Could not reach Xero"); }
  }

  async function onTest() {
    try {
      const res = await test.mutateAsync();
      toast.success(`Connected to ${res.organisation}`);
    } catch (e: any) { toast.error(e?.message ?? "Connection test failed"); }
  }

  async function loadTaxRates() {
    try {
      const list = await taxRates.mutateAsync();
      setRateList(list);
      if (!list.length) toast.error("Xero returned no sales tax rates for this organisation.");
      else toast.success(`${list.length} tax rates loaded from Xero`);
    } catch (e: any) { toast.error(e?.message ?? "Could not load tax rates"); }
  }

  function taxSelect(field: "default_tax_type" | "zero_rated_tax_type") {
    const current = form?.[field] ?? "";
    const known = rateList.some((r) => r.taxType === current);
    return (
      <select className={input} value={current} disabled={!canManage || !rateList.length}
        onChange={(e) => set({ [field]: e.target.value })}>
        {!rateList.length && <option value={current}>{current || "Load tax rates first"}</option>}
        {rateList.length > 0 && !known && current && <option value={current}>{current} (not in Xero)</option>}
        {rateList.map((r) => (
          <option key={r.taxType} value={r.taxType}>{r.name} — {r.rate}% ({r.taxType})</option>
        ))}
      </select>
    );
  }

  async function backfill(kind: "customers" | "invoices") {
    if (!tenantId) return;
    try {
      const ids = await fetchBackfillIds(tenantId, kind, fromDate);
      if (!ids.length) { toast.info("Nothing left to push."); return; }
      let ok = 0, failed = 0;
      // Invoice pushes involve several Xero calls per record. Keep each request
      // short, and never let one dead invocation abort the whole run — the edge
      // worker can be killed mid-flight, which the browser reports as a CORS /
      // "Failed to fetch" error.
      const size = kind === "invoices" ? 2 : 5;
      const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
      for (let i = 0; i < ids.length; i += size) {
        const chunk = ids.slice(i, i + size);
        let lastError = "";
        let attempt = 0;
        for (; attempt < 3; attempt++) {
          setProgress(
            `Pushing ${Math.min(i + size, ids.length)} of ${ids.length} ${kind}` +
            `${attempt ? ` (retry ${attempt})` : ""} — ${ok} done, ${failed} failed…`,
          );
          try {
            const res = await push.mutateAsync({
              entity_type: kind === "customers" ? "customer" : "invoice",
              entity_ids: chunk,
            });
            ok += res.succeeded ?? 0; failed += res.failed ?? 0;
            lastError = "";
            break;
          } catch (e: any) {
            lastError = e?.message ?? "Request failed";
            await sleep(3000 * (attempt + 1));
          }
        }
        if (lastError) failed += chunk.length;
        await sleep(600); // stay under Xero's per-minute call ceiling
      }
      setProgress(null);
      counts.refetch();
      if (failed) toast.error(`${ok} pushed, ${failed} failed — see the Xero sync log, then run the push again for the rest.`);
      else toast.success(`${ok} ${kind} pushed to Xero.`);
    } catch (e: any) { setProgress(null); toast.error(e?.message ?? "Push failed"); }
  }

  const pendingQueue = useMemo(() => (queueQ.data ?? []).length, [queueQ.data]);
  const unlinked = counts.data?.customers ?? 0;
  const totalCustomers = unlinked + (counts.data?.linkedCustomers ?? 0);

  return (
    <>
      <AppHeader
        title="Xero"
        subtitle="Customers, invoices and credit notes · payment syncing optional."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Link to="/admin/settings/xero-customers" className="inline-flex h-10 items-center gap-2 rounded-xl border border-border bg-white px-3 text-sm font-medium hover:bg-muted">
              <Users className="h-4 w-4" /> Xero customers
            </Link>
            <Link to="/admin/settings/billing-item-codes" className="inline-flex h-10 items-center gap-2 rounded-xl border border-border bg-white px-3 text-sm font-medium hover:bg-muted">
              <Link2 className="h-4 w-4" /> Item codes
            </Link>
            <Link to="/admin/settings/xero-log" className="inline-flex h-10 items-center gap-2 rounded-xl border border-border bg-white px-3 text-sm font-medium hover:bg-muted">
              <ListChecks className="h-4 w-4" /> Sync log
            </Link>
          </div>
        }
      />
      <div className="flex-1 space-y-4 p-4 sm:p-6">
        {!form || settingsQ.isLoading ? (
          <div className="flex items-center justify-center gap-2 py-20 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" /> Loading…
          </div>
        ) : (
          <>
            {/* Connection */}
            <div className="sk-card p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 font-semibold"><PlugZap className="h-4 w-4" /> Connection</div>
                  <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
                    Choose which Xero organisation this system posts into. Everything below only applies to that organisation.
                  </p>
                </div>
                <button onClick={onTest} disabled={!canManage || !form.xero_tenant_id || test.isPending}
                  className="inline-flex h-10 items-center gap-2 rounded-xl border border-border bg-white px-3 text-sm font-semibold disabled:opacity-50">
                  {test.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />} Test connection
                </button>
              </div>

              <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
                <div>
                  <div className={label}>Xero organisation</div>
                  <select className={input} value={form.xero_tenant_id ?? ""} disabled={!canManage}
                    onChange={(e) => {
                      const chosen = orgList.find((o) => o.tenantId === e.target.value);
                      set({ xero_tenant_id: e.target.value || null, xero_tenant_name: chosen?.tenantName ?? form.xero_tenant_name });
                    }}>
                    <option value="">{form.xero_tenant_name ? `${form.xero_tenant_name} (saved)` : "Not selected"}</option>
                    {orgList.map((o) => <option key={o.tenantId} value={o.tenantId}>{o.tenantName}</option>)}
                    {form.xero_tenant_id && !orgList.some((o) => o.tenantId === form.xero_tenant_id) && (
                      <option value={form.xero_tenant_id}>{form.xero_tenant_name ?? form.xero_tenant_id}</option>
                    )}
                  </select>
                </div>
                <button onClick={loadOrgs} disabled={!canManage || orgs.isPending}
                  className="inline-flex h-10 items-center gap-2 rounded-xl border border-border bg-white px-3 text-sm font-semibold disabled:opacity-50">
                  {orgs.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />} Load organisations
                </button>
              </div>

              {form.last_test_result && (
                <p className="mt-2 text-xs text-muted-foreground">
                  Last test: {form.last_test_result}
                  {form.last_test_at ? ` · ${new Date(form.last_test_at).toLocaleString("en-ZA")}` : ""}
                </p>
              )}

              <div className="mt-4 flex flex-wrap gap-4">
                <label className="flex items-center gap-2 text-sm">
                  <input type="checkbox" checked={!!form.enabled} disabled={!canManage}
                    onChange={(e) => set({ enabled: e.target.checked })} />
                  Xero sync enabled
                </label>
                <label className="flex items-center gap-2 text-sm">
                  <input type="checkbox" checked={!!form.auto_push} disabled={!canManage || !form.enabled}
                    onChange={(e) => set({ auto_push: e.target.checked })} />
                  Push new invoices and credit notes automatically
                </label>
              </div>
              <div className="mt-4 flex items-center gap-3 border-t border-border pt-4">
                <Switch id="sync-payments" checked={form.sync_payments === true}
                  disabled={!canManage || !form.enabled}
                  onCheckedChange={(checked) => set({ sync_payments: checked })} />
                <label htmlFor="sync-payments" className="text-sm font-semibold">Sync payments to Xero</label>
              </div>
              <p className="mt-2 text-sm text-muted-foreground">
                {form.sync_payments
                  ? "Payments will be posted to the mapped Xero accounts. Automatic payment pushes also require auto-push to be on."
                  : "Off — payments stay recorded here; invoices are sent without payments for bank reconciliation in Xero."}
              </p>
            </div>

            {/* Account mapping */}
            <div className="sk-card p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="font-semibold">Account & tax mapping</div>
                  <p className="mt-1 text-sm text-muted-foreground">These must match the codes in Xero's chart of accounts.</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button onClick={() => { allAccounts.refetch(); bankAccounts.refetch(); }}
                    disabled={!canManage || !form.xero_tenant_id || allAccounts.isFetching}
                    className="inline-flex h-10 items-center gap-2 rounded-xl border border-border bg-white px-3 text-sm font-semibold disabled:opacity-50">
                    {allAccounts.isFetching ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />} Refresh accounts
                  </button>
                  <button onClick={loadTaxRates} disabled={!canManage || !form.xero_tenant_id || taxRates.isPending}
                    className="inline-flex h-10 items-center gap-2 rounded-xl border border-border bg-white px-3 text-sm font-semibold disabled:opacity-50">
                    {taxRates.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />} Load tax rates
                  </button>
                </div>
              </div>
              <div className="mt-4 grid gap-3 sm:grid-cols-3">
                <div>
                  <div className={label}>Default sales account</div>
                  {revenueAccounts.length > 0 ? (
                    salesSelect(form.default_sales_account ?? "", (v) => set({ default_sales_account: v }), "Select an account")
                  ) : (
                    <input className={input} value={form.default_sales_account ?? ""} disabled={!canManage}
                      onChange={(e) => set({ default_sales_account: e.target.value })}
                      placeholder={allAccounts.isFetching ? "Loading…" : "200"} />
                  )}
                  {allAccounts.isError && (
                    <p className="mt-1 text-xs text-amber-700">Could not load Xero accounts — you can still type a code.</p>
                  )}
                </div>
                <div>
                  <div className={label}>VAT tax type</div>
                  {taxSelect("default_tax_type")}
                  <p className="mt-1 text-xs text-muted-foreground">South Africa: "Standard Rate Sales" is 15% (OUTPUT3).</p>
                </div>
                <div>
                  <div className={label}>Zero-rated tax type</div>
                  {taxSelect("zero_rated_tax_type")}
                </div>
                <div>
                  <div className={label}>Prices are</div>
                  <select className={input} value={form.line_amount_type} disabled={!canManage}
                    onChange={(e) => set({ line_amount_type: e.target.value })}>
                    <option value="Inclusive">VAT inclusive</option>
                    <option value="Exclusive">VAT exclusive</option>
                    <option value="NoTax">No VAT</option>
                  </select>
                </div>
              </div>

              <div className="mt-5 text-sm font-semibold">Sales account per service (optional)</div>
              <div className="mt-2 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {SERVICES.map((s) => (
                  <div key={s.key}>
                    <div className={label}>{s.label}</div>
                    {revenueAccounts.length > 0 ? (
                      salesSelect(
                        form.service_account_codes?.[s.key] ?? "",
                        (v) => set({ service_account_codes: { ...(form.service_account_codes ?? {}), [s.key]: v } }),
                        `Use default (${form.default_sales_account || "200"})`,
                      )
                    ) : (
                      <input className={input} disabled={!canManage}
                        value={form.service_account_codes?.[s.key] ?? ""}
                        placeholder={form.default_sales_account || "200"}
                        onChange={(e) => set({ service_account_codes: { ...(form.service_account_codes ?? {}), [s.key]: e.target.value } })} />
                    )}
                  </div>
                ))}
              </div>

              {form.sync_payments === true && <>
              <div className="mt-5 text-sm font-semibold">Bank account per payment method</div>
              <p className="text-xs text-muted-foreground">
                Payments recorded here post to these Xero accounts. A payment with no mapped account cannot sync.
              </p>
              {bankAccounts.isError && (
                <p className="mt-1 text-xs text-amber-700">
                  Could not load Xero bank accounts ({(bankAccounts.error as Error)?.message}). You can still type a code.
                </p>
              )}
              {!form.payment_accounts?.payfast && (
                <p className="mt-1 flex items-center gap-1 text-xs font-medium text-amber-700">
                  <AlertTriangle className="h-3.5 w-3.5" /> PayFast has no bank account mapped — online payments will fail to sync to Xero.
                </p>
              )}
              <div className="mt-2 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {PAYMENT_METHODS.map((m) => (
                  <div key={m}>
                    <div className={label}>{m === "yoko" ? "Yoco" : m}</div>
                    {(bankAccounts.data?.length ?? 0) > 0 ? (
                      <select className={input} disabled={!canManage}
                        value={form.payment_accounts?.[m] ?? ""}
                        onChange={(e) => set({ payment_accounts: { ...(form.payment_accounts ?? {}), [m]: e.target.value } })}>
                        <option value="">Not mapped</option>
                        {(bankAccounts.data ?? []).map((a) => (
                          <option key={a.code} value={a.code}>{a.displayCode ? `${a.displayCode} — ${a.name}` : a.name}</option>
                        ))}
                        {form.payment_accounts?.[m] && !(bankAccounts.data ?? []).some((a) => a.code === form.payment_accounts[m]) && (
                          <option value={form.payment_accounts[m]}>{form.payment_accounts[m]} (not a Xero bank account — please re-select)</option>
                        )}
                      </select>
                    ) : (
                      <input className={input} disabled={!canManage}
                        value={form.payment_accounts?.[m] ?? ""} placeholder={bankAccounts.isFetching ? "Loading…" : "e.g. 090"}
                        onChange={(e) => set({ payment_accounts: { ...(form.payment_accounts ?? {}), [m]: e.target.value } })} />
                    )}
                  </div>
                ))}
              </div>

              <div className="mt-5 text-sm font-semibold">Customer credit account</div>
              <p className="text-xs text-muted-foreground">
                Payments in advance and credit carried over from a re-bill are held in this Xero account, and invoices settled
                from credit are marked paid from it. Leave it empty and credit is not sent to Xero.
              </p>
              <div className="mt-2 max-w-sm">
                {creditAccounts.length > 0 ? (
                  <select className={input} disabled={!canManage} aria-label="Customer credit account"
                    value={form.credit_account ?? ""}
                    onChange={(e) => set({ credit_account: e.target.value || null })}>
                    <option value="">Not sent to Xero</option>
                    {creditAccounts.map((a) => (
                      <option key={a.code} value={a.code}>{a.code} — {a.name}</option>
                    ))}
                    {form.credit_account && !creditAccounts.some((a) => a.code === form.credit_account) && (
                      <option value={form.credit_account}>{form.credit_account} (payments not enabled in Xero — please check)</option>
                    )}
                  </select>
                ) : (
                  <input className={input} disabled={!canManage} aria-label="Customer credit account"
                    value={form.credit_account ?? ""} placeholder={allAccounts.isFetching ? "Loading…" : "e.g. 9001/000"}
                    onChange={(e) => set({ credit_account: e.target.value || null })} />
                )}
                <p className="mt-1 text-xs text-muted-foreground">
                  Only liability accounts with "Enable payments to this account" ticked in Xero are listed.
                </p>
              </div>
              </>}
              <div className="mt-5 flex justify-end">
                <button onClick={onSave} disabled={!canManage || save.isPending}
                  className="inline-flex h-10 items-center gap-2 rounded-xl bg-sk-coral px-4 text-sm font-semibold text-white hover:bg-sk-coral-dark disabled:opacity-50">
                  {save.isPending && <Loader2 className="h-4 w-4 animate-spin" />} Save settings
                </button>
              </div>
            </div>

            {/* Backfill */}
            <div className="sk-card p-5">
              <div className="font-semibold">Push existing data</div>
              <p className="mt-1 text-sm text-muted-foreground">
                Drafts are never sent. Only issued, part-paid and paid invoices go across.
              </p>
              {unlinked > 0 && (
                <p className="mt-3 rounded-lg border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900">
                  <span className="font-semibold">
                    {unlinked.toLocaleString()} of {totalCustomers.toLocaleString()} customers are not linked to a Xero contact.
                  </span>{" "}
                  Every invoice for an unlinked customer costs up to four extra Xero calls (three searches plus a
                  create), which is slow and burns the 60-calls-per-minute limit. Match them in bulk on the{" "}
                  <Link to="/admin/settings/xero-customers" className="font-medium underline">Xero customers</Link>{" "}
                  screen first — after that each invoice is a single call.
                </p>
              )}
              <div className="mt-4 flex flex-wrap items-end gap-3">
                <div>
                  <div className={label}>Invoices issued from</div>
                  <input type="date" className={input} value={fromDate} onChange={(e) => setFromDate(e.target.value)} />
                </div>
                <button onClick={() => backfill("customers")} disabled={!canManage || !form.enabled || push.isPending}
                  className="inline-flex h-10 items-center gap-2 rounded-xl border border-border bg-white px-3 text-sm font-semibold disabled:opacity-50">
                  <Users className="h-4 w-4" /> Push customers ({counts.data?.customers ?? 0})
                </button>
                <button onClick={() => backfill("invoices")} disabled={!canManage || !form.enabled || push.isPending}
                  className="inline-flex h-10 items-center gap-2 rounded-xl bg-sk-coral px-3 text-sm font-semibold text-white hover:bg-sk-coral-dark disabled:opacity-50">
                  <FileText className="h-4 w-4" /> Push invoices ({counts.data?.invoices ?? 0})
                </button>
              </div>
              {progress && (
                <div className="mt-3 flex items-center gap-2 text-sm text-muted-foreground">
                  <Loader2 className="h-4 w-4 animate-spin" /> {progress}
                </div>
              )}
              {!form.enabled && (
                <p className="mt-3 rounded-lg border border-dashed border-border bg-sk-surface-muted p-3 text-xs text-muted-foreground">
                  Turn on "Xero sync enabled" and save before pushing anything.
                </p>
              )}
            </div>

            {/* Queue */}
            <div className="sk-card p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="font-semibold">Auto-push queue</div>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {pendingQueue === 0 ? "Nothing waiting." : `${pendingQueue} item${pendingQueue === 1 ? "" : "s"} waiting or failed.`}
                  </p>
                </div>
                <button onClick={async () => {
                  try { const r = await runQueue.mutateAsync(); toast.success(`Processed ${r.processed} · ${r.done} sent · ${r.failed} failed`); }
                  catch (e: any) { toast.error(e?.message ?? "Queue run failed"); }
                }} disabled={!canManage || runQueue.isPending}
                  className="inline-flex h-10 items-center gap-2 rounded-xl border border-border bg-white px-3 text-sm font-semibold disabled:opacity-50">
                  {runQueue.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />} Run now
                </button>
              </div>

              {(queueQ.data ?? []).length > 0 && (
                <div className="mt-4 overflow-hidden rounded-lg border border-border">
                  <table className="w-full text-sm">
                    <thead className="bg-sk-surface-muted text-xs text-muted-foreground">
                      <tr>
                        <th className="px-3 py-2 text-left font-medium">Type</th>
                        <th className="px-3 py-2 text-left font-medium">Status</th>
                        <th className="px-3 py-2 text-left font-medium">Attempts</th>
                        <th className="px-3 py-2 text-left font-medium">Last error</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {(queueQ.data ?? []).slice(0, 25).map((row: any) => (
                        <tr key={row.id} className="align-top">
                          <td className="px-3 py-2">{row.entity_type}</td>
                          <td className="px-3 py-2">
                            <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${row.status === "failed" ? "bg-destructive/10 text-destructive" : "bg-sk-orange-soft text-sk-orange"}`}>
                              {row.status}
                            </span>
                          </td>
                          <td className="px-3 py-2 text-muted-foreground">{row.attempts ?? 0}</td>
                          <td className="px-3 py-2 text-xs text-muted-foreground">{row.last_error ?? "—"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <GoLiveResetCard tenantId={tenantId} canManage={canManage} />
          </>
        )}
      </div>
    </>
  );
}

/**
 * Danger zone: clears every invoice, payment, credit note and Xero link so the
 * first live sync starts from a clean slate. Customers and pets are kept.
 */
function GoLiveResetCard({ tenantId, canManage }: { tenantId: string | null; canManage: boolean }) {
  const [confirm, setConfirm] = useState("");
  const reset = useXeroResetBilling(tenantId);

  async function run() {
    try {
      const res = await reset.mutateAsync();
      const total = Object.values(res ?? {}).reduce((a, b) => a + Number(b || 0), 0);
      setConfirm("");
      toast.success(`Billing data cleared — ${total.toLocaleString()} records removed or reset`);
    } catch (e: any) { toast.error(e?.message ?? "Reset failed"); }
  }

  return (
    <div className="sk-card border-destructive/40 p-5">
      <div className="flex items-start gap-3">
        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-destructive" />
        <div className="flex-1">
          <div className="font-semibold text-destructive">Prepare for go-live</div>
          <p className="mt-1 text-sm text-muted-foreground">
            Deletes every invoice, quote, payment, credit note and refund, and clears all Xero links
            so matching starts fresh against the live Xero organisation. Customers, pets and bookings
            are kept. This cannot be undone.
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <input value={confirm} onChange={(e) => setConfirm(e.target.value)} placeholder="Type RESET to confirm"
              className="h-10 w-56 rounded-xl border border-border bg-white px-3 text-sm" />
            <button onClick={run} disabled={!canManage || confirm !== "RESET" || reset.isPending}
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-destructive px-3 text-sm font-semibold text-destructive-foreground disabled:opacity-50">
              {reset.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <AlertTriangle className="h-4 w-4" />}
              Clear billing data
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
