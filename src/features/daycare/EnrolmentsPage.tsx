import { daycareTabs } from "./DaycareBillingPage";
import { useHasPermission } from "@/lib/permissions/permissions";
import { useMemo, useState } from "react";
import { Plus, ArrowLeftRight, Pencil, Trash2, FileText, Search } from "lucide-react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { AppHeader } from "@/components/layout/AppHeader";
import { useCurrentTenant } from "@/lib/tenant/TenantContext";
import { useDaycareEnrolments, useDaycareWorkflowSettings, useDeleteEnrolment, WEEKDAY_LABEL, type DaycareEnrolment, type Weekday } from "./queries";
import { groupHouseholds } from "./households";
import { EnrolmentDrawer } from "./EnrolmentDrawer";
import { DaySwapDialog } from "./DaySwapDialog";
import { useConfirm } from "@/components/ui/confirm-dialog";
import { NewQuoteDrawer } from "@/features/quotes/NewQuoteDrawer";
import { Can } from "@/components/auth/Can";
import { useColumnTable, type ColumnDef } from "@/components/table/useColumnTable";
import { useDaycarePaymentStatuses } from "./useDaycarePaymentStatuses";
import { DaycarePaymentChip } from "./DaycarePaymentChip";

const zar = (n: number) => `R${n.toLocaleString("en-ZA", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const enrolmentColumns: ColumnDef<DaycareEnrolment>[] = [
  { key: "pet", label: "Pet", get: (r) => r.pet?.name ?? "" },
  { key: "owner", label: "Owner", get: (r) => r.customer?.full_name ?? "" },
  { key: "plan", label: "Plan", filter: "select", get: (r) => r.plan?.name ?? "No plan" },
  {
    key: "days", label: "Days",
    get: (r) => (r.selected_days ?? []).map((d) => WEEKDAY_LABEL[d as Weekday] ?? d).join(" "),
    sortValue: (r) => (r.selected_days ?? []).length,
  },
  { key: "start", label: "Start", get: (r) => r.start_date ?? "" },
  { key: "end", label: "End", get: (r) => r.end_date ?? "" },
  { key: "status", label: "Status", filter: "select", get: (r) => (r.active ? "Active" : "Inactive") },
];

export default function EnrolmentsPage() {
  const { tenant } = useCurrentTenant();
  const tenantId = tenant?.id ?? null;
  const navigate = useNavigate();
  const canBill = useHasPermission("invoicing.run_monthly");
  const confirm = useConfirm();
  const [showInactive, setShowInactive] = useState(false);
  const listQ = useDaycareEnrolments(tenantId, { activeOnly: !showInactive });
  const del = useDeleteEnrolment(tenantId as string);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editing, setEditing] = useState<DaycareEnrolment | null>(null);
  const [swapEnrolment, setSwapEnrolment] = useState<DaycareEnrolment | null>(null);
  const [quoteOpen, setQuoteOpen] = useState(false);

  const rows = useMemo(() => listQ.data ?? [], [listQ.data]);
  const paymentCustomerIds = useMemo(() => rows.map((row) => row.customer_id), [rows]);
  const paymentByCustomer = useDaycarePaymentStatuses(tenantId, paymentCustomerIds);
  const settingsQ = useDaycareWorkflowSettings(tenantId);
  const extraDogPct = Number(settingsQ.data?.extra_dog_discount_pct ?? 0);
  const [params, setParams] = useSearchParams();
  const view = params.get("view") === "dog" ? "dog" : "household";
  const search = params.get("q") ?? "";
  const setParam = (key: string, value: string) =>
    setParams((prev) => { const next = new URLSearchParams(prev); if (value) next.set(key, value); else next.delete(key); return next; }, { replace: true });
  const households = useMemo(() => {
    const q = search.trim().toLowerCase();
    return groupHouseholds(rows, extraDogPct).filter((h) =>
      !q || h.name.toLowerCase().includes(q) || (h.customerNumber ?? "").toLowerCase().includes(q)
        || h.dogs.some((d) => (d.enrolment.pet?.name ?? "").toLowerCase().includes(q)));
  }, [rows, extraDogPct, search]);
  const householdDogs = households.reduce((n, h) => n + h.dogs.length, 0);
  const householdTotal = households.reduce((n, h) => n + h.monthlyTotal, 0);
  const table = useColumnTable(rows, enrolmentColumns, "sk.daycare.enrolments", { key: "pet", asc: true });

  async function onDelete(r: DaycareEnrolment) {
    if (!(await confirm({ title: `Delete enrolment for ${r.pet?.name ?? "this pet"}?`, description: "Any auto-created draft invoice line will also be removed.", confirmLabel: "Delete", tone: "destructive" }))) return;
    try {
      await del.mutateAsync(r.id);
      toast.success("Enrolment deleted");
    } catch (err: any) {
      toast.error(err?.message ?? "Failed to delete");
    }
  }

  return (
    <>
      <AppHeader
        title="Daycare"
        subtitle="Ongoing enrolments by household, and per-day swaps."
        tabs={daycareTabs(navigate, "Enrolments", canBill)}
        actions={
          <div className="flex items-center gap-2">
            <label className="flex items-center gap-2 text-xs text-muted-foreground">
              <input type="checkbox" checked={showInactive} onChange={(e) => setShowInactive(e.target.checked)} />
              Show inactive
            </label>
            <Can code="bookings.create">
              <button
                onClick={() => setQuoteOpen(true)}
                className="inline-flex h-9 items-center gap-2 rounded-lg border border-border bg-white px-3 text-sm font-semibold hover:bg-sk-surface-muted"
              >
                <FileText className="h-4 w-4" /> Quote a place
              </button>
            </Can>
            <button
              onClick={() => { setEditing(null); setDrawerOpen(true); }}
              className="inline-flex h-9 items-center gap-2 rounded-lg bg-sk-coral px-3 text-sm font-semibold text-white hover:bg-sk-coral-dark"
            >
              <Plus className="h-4 w-4" /> New enrolment
            </button>
          </div>
        }
      />
      <div className="flex-1 p-6">
        <div className="mb-3 flex flex-wrap items-center gap-3">
          <div className="inline-flex rounded-lg border border-border bg-white p-0.5 text-sm" role="group" aria-label="Enrolment view">
            {([["household", "By household"], ["dog", "By dog"]] as const).map(([key, label]) => (
              <button key={key} type="button" aria-pressed={view === key}
                onClick={() => setParam("view", key === "household" ? "" : key)}
                className={view === key ? "rounded-md bg-sk-coral px-3 py-1.5 font-semibold text-white" : "rounded-md px-3 py-1.5 text-muted-foreground hover:bg-sk-surface-muted"}>
                {label}
              </button>
            ))}
          </div>
          {view === "household" && (
            <label className="relative block w-full max-w-xs">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input value={search} onChange={(e) => setParam("q", e.target.value)} aria-label="Search households"
                placeholder="Client, SK number or dog…"
                className="h-9 w-full rounded-lg border border-border bg-white pl-9 pr-3 text-sm" />
            </label>
          )}
        </div>
        {view === "household" && (
          <>
            <div className="mb-2 text-xs text-muted-foreground">
              {households.length} household{households.length === 1 ? "" : "s"} · {householdDogs} dog{householdDogs === 1 ? "" : "s"} · {zar(householdTotal)} a month
              {extraDogPct > 0 ? ` · additional dogs ${extraDogPct}% off` : ""}
            </div>
            <div className="sk-card overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-sk-surface-muted text-left text-xs font-medium uppercase tracking-wide text-muted-foreground">
                    <tr>
                      <th className="px-5 py-3">Client</th>
                      <th className="px-5 py-3">Dogs, plan and days</th>
                      <th className="px-5 py-3">Daycare payment</th>
                      <th className="px-5 py-3 text-right">Monthly</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {listQ.isLoading && (
                      <tr><td colSpan={4} className="px-5 py-10 text-center text-muted-foreground">Loading enrolments…</td></tr>
                    )}
                    {listQ.isError && (
                      <tr><td colSpan={4} className="px-5 py-10 text-center text-sk-coral-dark">Enrolments could not be loaded. Please refresh.</td></tr>
                    )}
                    {!listQ.isLoading && !listQ.isError && households.length === 0 && (
                      <tr><td colSpan={4} className="px-5 py-10 text-center text-muted-foreground">
                        {rows.length === 0 ? "No enrolments yet." : "No households match this search."}
                      </td></tr>
                    )}
                    {households.map((h) => (
                      <tr key={h.customerId} className="align-top hover:bg-sk-surface-muted/40">
                        <td className="px-5 py-3">
                          <Link to={`/admin/customers/${h.customerId}`} className="font-medium hover:text-sk-coral-dark hover:underline">{h.name}</Link>
                          <div className="text-xs text-muted-foreground">
                            {h.customerNumber ?? "No SK number"} · {h.dogs.length} dog{h.dogs.length === 1 ? "" : "s"}
                          </div>
                        </td>
                        <td className="px-5 py-3">
                          <div className="space-y-2">
                            {h.dogs.map((d) => (
                              <div key={d.enrolment.id} className="flex flex-wrap items-center gap-x-3 gap-y-1">
                                <span className="w-28 shrink-0 font-medium">
                                  {d.enrolment.pet?.id
                                    ? <Link to={`/admin/pets/${d.enrolment.pet.id}`} className="hover:text-sk-coral-dark hover:underline">{d.enrolment.pet.name ?? "-"}</Link>
                                    : d.enrolment.pet?.name ?? "-"}
                                </span>
                                <span className="w-24 shrink-0 text-muted-foreground">{d.enrolment.plan?.name ?? "No plan"}</span>
                                <span className="flex w-36 shrink-0 flex-wrap gap-1">
                                  {(d.enrolment.selected_days ?? []).map((day) => (
                                    <span key={day} className="rounded bg-sk-turquoise-soft px-1.5 py-0.5 text-[10px] font-semibold text-sk-turquoise-dark">
                                      {WEEKDAY_LABEL[day as Weekday] ?? day}
                                    </span>
                                  ))}
                                </span>
                                <span className="w-40 shrink-0 tabular-nums">
                                  {zar(d.amount)}
                                  {d.special && <span className="ml-1 rounded bg-sk-orange-soft px-1.5 py-0.5 text-[10px] font-semibold text-sk-orange">Special price</span>}
                                  {d.discountPct > 0 && <span className="ml-1 text-[11px] text-muted-foreground">{d.discountPct}% off</span>}
                                  {!d.enrolment.active && <span className="ml-1 text-[11px] text-muted-foreground">Inactive</span>}
                                </span>
                                <span className="inline-flex gap-1">
                                  <button onClick={() => setSwapEnrolment(d.enrolment)} aria-label={`Swap a day for ${d.enrolment.pet?.name ?? "dog"}`}
                                    className="inline-flex items-center gap-1 rounded-lg border border-border px-2 py-1 text-xs hover:bg-sk-surface-muted">
                                    <ArrowLeftRight className="h-3.5 w-3.5" /> Swap
                                  </button>
                                  <button onClick={() => { setEditing(d.enrolment); setDrawerOpen(true); }} aria-label={`Edit ${d.enrolment.pet?.name ?? "dog"}`}
                                    className="inline-flex items-center gap-1 rounded-lg border border-border px-2 py-1 text-xs hover:bg-sk-surface-muted">
                                    <Pencil className="h-3.5 w-3.5" /> Edit
                                  </button>
                                  <button onClick={() => onDelete(d.enrolment)} disabled={del.isPending} aria-label={`Delete ${d.enrolment.pet?.name ?? "dog"}`}
                                    className="inline-flex items-center rounded-lg border border-border px-2 py-1 text-xs text-sk-coral-dark hover:bg-sk-coral-soft disabled:opacity-50">
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                </span>
                              </div>
                            ))}
                          </div>
                        </td>
                        <td className="px-5 py-3">
                          <DaycarePaymentChip tenantId={tenantId as string} customerId={h.customerId} payment={paymentByCustomer[h.customerId]} />
                        </td>
                        <td className="px-5 py-3 text-right font-semibold tabular-nums">{zar(h.monthlyTotal)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}
        {view === "dog" && (<>
        <div className="mb-2 flex items-center justify-between text-xs text-muted-foreground">
          <span>Showing {table.rows.length} of {table.total}</span>
          {table.active && (
            <button onClick={table.clear} className="font-medium text-sk-coral-dark hover:underline">Clear filters</button>
          )}
        </div>
        <div className="sk-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-sk-surface-muted text-left text-xs font-medium uppercase tracking-wide text-muted-foreground">
                <tr>
                  {enrolmentColumns.map((c) => table.headerCell(c.key))}
                  <th className="px-5 py-3">Daycare payment</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
                <tr>
                  {enrolmentColumns.map((c) => table.filterCell(c.key))}
                  <th />
                  <th />
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {table.rows.length === 0 && (
                  <tr><td colSpan={9} className="px-5 py-10 text-center text-muted-foreground">
                    {rows.length === 0 ? "No enrolments yet." : "No enrolments match these filters."}
                  </td></tr>
                )}
                {table.rows.map((r) => (
                  <tr key={r.id} className="hover:bg-sk-surface-muted/40">
                    <td className="px-5 py-3 font-medium">
                      {r.pet?.id ? (
                        <Link to={`/admin/pets/${r.pet.id}`} className="hover:text-sk-coral-dark hover:underline">
                          {r.pet.name ?? "-"}
                        </Link>
                      ) : (
                        r.pet?.name ?? "-"
                      )}
                    </td>
                    <td className="px-5 py-3 text-muted-foreground">
                      {r.customer?.id ? (
                        <Link to={`/admin/customers/${r.customer.id}`} className="hover:text-sk-coral-dark hover:underline">
                          {r.customer.full_name ?? ""}
                        </Link>
                      ) : (
                        r.customer?.full_name ?? ""
                      )}
                    </td>
                    <td className="px-5 py-3">{r.plan?.name ?? "-"}</td>
                    <td className="px-5 py-3">
                      <div className="flex flex-wrap gap-1">
                        {(r.selected_days ?? []).map((d) => (
                          <span key={d} className="rounded bg-sk-turquoise-soft px-1.5 py-0.5 text-[10px] font-semibold text-sk-turquoise-dark">
                            {WEEKDAY_LABEL[d as Weekday] ?? d}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="px-5 py-3 tabular-nums">{r.start_date}</td>
                    <td className="px-5 py-3 tabular-nums">{r.end_date ?? "-"}</td>
                    <td className="px-5 py-3">
                      {r.active ? (
                        <span className="rounded-full bg-sk-green/10 px-2 py-0.5 text-xs font-medium text-sk-green">Active</span>
                      ) : (
                        <span className="rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground">Inactive</span>
                      )}
                    </td>
                    <td className="px-5 py-3">
                      <DaycarePaymentChip tenantId={tenantId as string} customerId={r.customer_id} payment={paymentByCustomer[r.customer_id]} compact />
                    </td>
                    <td className="px-5 py-3 text-right">
                      <div className="inline-flex gap-2">
                        <button onClick={() => setSwapEnrolment(r)}
                          className="inline-flex items-center gap-1 rounded-lg border border-border px-2 py-1 text-xs hover:bg-sk-surface-muted">
                          <ArrowLeftRight className="h-3.5 w-3.5" /> Swap a day
                        </button>
                        <button onClick={() => { setEditing(r); setDrawerOpen(true); }}
                          className="inline-flex items-center gap-1 rounded-lg border border-border px-2 py-1 text-xs hover:bg-sk-surface-muted">
                          <Pencil className="h-3.5 w-3.5" /> Edit
                        </button>
                        <button onClick={() => onDelete(r)} disabled={del.isPending}
                          className="inline-flex items-center gap-1 rounded-lg border border-border px-2 py-1 text-xs text-sk-coral-dark hover:bg-sk-coral-soft disabled:opacity-50">
                          <Trash2 className="h-3.5 w-3.5" /> Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        </>)}
      </div>

      <EnrolmentDrawer tenantId={tenantId as string} open={drawerOpen} onOpenChange={setDrawerOpen} editing={editing} />
      {quoteOpen && tenantId && (
        <NewQuoteDrawer tenantId={tenantId} initialService="daycare" onClose={() => setQuoteOpen(false)} />
      )}
      <DaySwapDialog tenantId={tenantId as string} enrolment={swapEnrolment} open={!!swapEnrolment} onOpenChange={(v) => !v && setSwapEnrolment(null)} />
    </>
  );
}