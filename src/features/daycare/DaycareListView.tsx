import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { CheckCircle2, LogOut, XCircle, Search, ArrowUp, ArrowDown } from "lucide-react";
import { toast } from "sonner";
import { AttendanceRow, AttendanceStatus, ExpectedItem, useUpsertAttendance } from "./queries";
import { PetAvatar } from "@/features/pets/photo/PetAvatar";
import { usePetPhotos } from "@/features/pets/photo/petPhotoQueries";
import { AddGroomButton, GroomTodayChip, type PetGroomToday } from "@/features/grooming/daycareLink";
import { DaycarePaymentChip } from "./DaycarePaymentChip";
import type { DaycarePaymentStatus } from "./paymentStatus";


interface Props {
  tenantId: string;
  attendanceDate: string;
  expectedItems: ExpectedItem[];
  attendance: AttendanceRow[];
  groomsByPet?: Map<string, PetGroomToday>;
  paymentByCustomer?: Record<string, DaycarePaymentStatus>;
  onAddGroom?: (petId: string, customerId: string) => void;
}

type Row = {
  key: string;
  pet_id: string;
  customer_id: string;
  pet_name: string;
  customer_name: string;
  plan_name: string | null;
  status: AttendanceStatus | "expected";
  attendance: AttendanceRow | null;
  badge?: string;
  mode: "expected" | "checked_in" | "history";
};

const STATUS_META: Record<string, { label: string; className: string }> = {
  expected: { label: "Expected", className: "bg-muted text-muted-foreground" },
  checked_in: { label: "Checked in", className: "bg-sk-green-soft text-sk-green" },
  checked_out: { label: "Checked out", className: "bg-sk-turquoise-soft text-sk-turquoise-dark" },
  not_arrived: { label: "No-show", className: "bg-sk-orange-soft text-sk-orange" },
  walk_in: { label: "Walk-in", className: "bg-sk-coral-soft text-sk-coral-dark" },
};

const STATUS_ORDER: Record<string, number> = {
  checked_in: 0, expected: 1, walk_in: 2, checked_out: 3, not_arrived: 4,
};

const STATUS_FILTERS = ["expected", "checked_in", "checked_out", "not_arrived", "walk_in"] as const;

type SortCol = "pet" | "owner" | "plan" | "status";

const LS_SEARCH = "sk.daycare.list.search";
const LS_STATUS = "sk.daycare.list.status";
const LS_SORT = "sk.daycare.list.sort";

export function DaycareListView({ tenantId, attendanceDate, expectedItems, attendance, groomsByPet, paymentByCustomer = {}, onAddGroom }: Props) {
  const upsert = useUpsertAttendance(tenantId);
  const [busyKey, setBusyKey] = useState<string | null>(null);

  const [search, setSearch] = useState(() => localStorage.getItem(LS_SEARCH) ?? "");
  const [statusFilter, setStatusFilter] = useState(() => localStorage.getItem(LS_STATUS) ?? "");
  const [planFilter, setPlanFilter] = useState(() => localStorage.getItem("sk.daycare.list.plan") ?? "");
  const [sort, setSort] = useState<{ col: SortCol; asc: boolean }>(() => {
    try {
      const raw = localStorage.getItem(LS_SORT);
      if (raw) return JSON.parse(raw);
    } catch { /* ignore */ }
    return { col: "status", asc: true };
  });

  useEffect(() => { localStorage.setItem(LS_SEARCH, search); }, [search]);
  useEffect(() => { localStorage.setItem(LS_STATUS, statusFilter); }, [statusFilter]);
  useEffect(() => { localStorage.setItem("sk.daycare.list.plan", planFilter); }, [planFilter]);
  useEffect(() => { localStorage.setItem(LS_SORT, JSON.stringify(sort)); }, [sort]);

  function toggleSort(col: SortCol) {
    setSort((s) => (s.col === col ? { col, asc: !s.asc } : { col, asc: true }));
  }

  const allRows: Row[] = useMemo(() => {
    const attByPet = new Map(attendance.map((a) => [a.pet_id, a]));
    const expectedPetIds = new Set(expectedItems.map((it) => it.pet_id));
    const result: Row[] = [];

    for (const it of expectedItems) {
      const a = attByPet.get(it.pet_id) ?? null;
      const status: AttendanceStatus | "expected" = a?.status ?? "expected";
      const mode: Row["mode"] = a?.status === "checked_in" ? "checked_in" : "expected";
      result.push({
        key: it.key,
        pet_id: it.pet_id,
        customer_id: it.customer_id,
        pet_name: it.pet_name,
        customer_name: it.customer_name,
        plan_name: it.plan_name,
        status,
        attendance: a,
        badge: it.source === "swap-in" ? "Swap-in" : undefined,
        mode,
      });
    }

    // Walk-ins / attendance rows not in expected list
    for (const a of attendance) {
      if (expectedPetIds.has(a.pet_id)) continue;
      const isCheckedIn = a.status === "checked_in";
      result.push({
        key: a.id,
        pet_id: a.pet_id,
        customer_id: a.customer_id,
        pet_name: a.pet?.name ?? "Unknown",
        customer_name: a.customer?.full_name ?? "",
        plan_name: null,
        status: a.status,
        attendance: a,
        badge: "Walk-in",
        mode: isCheckedIn ? "checked_in" : "history",
      });
    }

    return result;
  }, [expectedItems, attendance]);

  const rows: Row[] = useMemo(() => {
    const q = search.trim().toLowerCase();
    const filtered = allRows.filter((r) => {
      if (statusFilter && r.status !== statusFilter) return false;
      if (planFilter && (r.plan_name ?? "No plan") !== planFilter) return false;
      if (!q) return true;
      return (
        r.pet_name.toLowerCase().includes(q) || r.customer_name.toLowerCase().includes(q)
      );
    });
    const dir = sort.asc ? 1 : -1;
    const sorted = [...filtered].sort((x, y) => {
      if (sort.col === "pet") return dir * x.pet_name.localeCompare(y.pet_name);
      if (sort.col === "owner") return dir * (x.customer_name || "").localeCompare(y.customer_name || "");
      if (sort.col === "plan") return dir * (x.plan_name || "").localeCompare(y.plan_name || "");
      const sx = STATUS_ORDER[x.status] ?? 99;
      const sy = STATUS_ORDER[y.status] ?? 99;
      if (sx !== sy) return dir * (sx - sy);
      return x.pet_name.localeCompare(y.pet_name);
    });
    return sorted;
  }, [allRows, search, statusFilter, planFilter, sort]);

  const photos = usePetPhotos(rows.map((r) => r.pet_id));

  async function setStatus(row: Row, status: AttendanceStatus) {

    setBusyKey(row.key);
    try {
      const nowIso = new Date().toISOString();
      await upsert.mutateAsync({
        id: row.attendance?.id,
        pet_id: row.pet_id,
        customer_id: row.customer_id,
        attendance_date: attendanceDate,
        status,
        expected: row.mode !== "history",
        checked_in_at:
          status === "checked_in" ? nowIso : row.attendance?.checked_in_at ?? null,
        checked_out_at:
          status === "checked_out" ? nowIso : row.attendance?.checked_out_at ?? null,
        notes: row.attendance?.notes ?? null,
      });
    } catch (err: any) {
      toast.error(err?.message ?? "Failed to update");
    } finally {
      setBusyKey(null);
    }
  }

  if (allRows.length === 0) {
    return (
      <div className="sk-card p-8 text-center text-sm text-muted-foreground">
        Nothing scheduled or checked in for this day.
      </div>
    );
  }

  const fmtTime = (iso: string | null) =>
    iso ? new Date(iso).toLocaleTimeString("en-ZA", { hour: "2-digit", minute: "2-digit" }) : "—";

  const filtering = Boolean(search.trim() || statusFilter || planFilter);
  const planOptions = Array.from(new Set(allRows.map((r) => r.plan_name ?? "No plan"))).sort();

  const SortTh = ({ col, label, className = "" }: { col: SortCol; label: string; className?: string }) => (
    <th className={`px-4 py-3 text-left font-medium ${className}`}>
      <button
        type="button"
        onClick={() => toggleSort(col)}
        className="inline-flex items-center gap-1 uppercase tracking-wide hover:text-foreground"
      >
        {label}
        {sort.col === col &&
          (sort.asc ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" />)}
      </button>
    </th>
  );

  return (
    <div className="sk-card overflow-hidden">
      <div className="flex flex-wrap items-center gap-2 border-b border-border p-3">
        <div className="relative min-w-[200px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search pet or owner…"
            className="h-9 w-full rounded-lg border border-border bg-white pl-9 pr-3 text-sm outline-none focus:ring-2 focus:ring-sk-coral/40"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="h-9 rounded-lg border border-border bg-white px-3 text-sm outline-none focus:ring-2 focus:ring-sk-coral/40"
        >
          <option value="">All statuses</option>
          {STATUS_FILTERS.map((s) => (
            <option key={s} value={s}>{STATUS_META[s].label}</option>
          ))}
        </select>
        <select
          value={planFilter}
          onChange={(e) => setPlanFilter(e.target.value)}
          className="h-9 rounded-lg border border-border bg-white px-3 text-sm outline-none focus:ring-2 focus:ring-sk-coral/40"
        >
          <option value="">All plans</option>
          {planOptions.map((p) => <option key={p} value={p}>{p}</option>)}
        </select>
        <div className="text-xs tabular-nums text-muted-foreground">
          Showing {rows.length} of {allRows.length}
        </div>
        {filtering && (
          <button
            onClick={() => { setSearch(""); setStatusFilter(""); setPlanFilter(""); }}
            className="h-9 rounded-lg border border-border px-3 text-xs font-medium hover:bg-muted"
          >
            Clear
          </button>
        )}
      </div>
      {rows.length === 0 && (
        <div className="p-8 text-center text-sm text-muted-foreground">
          No dogs match these filters.
        </div>
      )}
      <div className={`sk-scroll-x ${rows.length === 0 ? "hidden" : ""}`}>
        <table className="w-full min-w-[940px] text-sm">
          <thead className="bg-sk-surface-muted text-xs uppercase tracking-wide text-muted-foreground">
            <tr>
              <SortTh col="pet" label="Pet" />
              <SortTh col="owner" label="Owner" />
              <SortTh col="plan" label="Plan" className="hidden md:table-cell" />
              <th className="px-4 py-3 text-left font-medium">Daycare payment</th>
              <SortTh col="status" label="Status" />
              <th className="px-4 py-3 text-left font-medium hidden sm:table-cell">In / Out</th>
              <th className="px-4 py-3 text-right font-medium">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {rows.map((r) => {
              const meta = STATUS_META[r.status] ?? STATUS_META.expected;
              const busy = busyKey === r.key;
              return (
                <tr key={r.key} className="hover:bg-sk-surface-muted/60">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <PetAvatar petId={r.pet_id} petName={r.pet_name} photoUrl={photos.data?.[r.pet_id]?.url ?? null} size="xs" editable />
                      <Link

                        to={`/admin/pets/${r.pet_id}`}
                        className="font-semibold text-foreground hover:text-sk-coral-dark hover:underline underline-offset-2"
                      >
                        {r.pet_name}
                      </Link>
                      {r.badge && (
                        <span className="rounded-full bg-sk-turquoise-soft px-2 py-0.5 text-[10px] font-medium text-sk-turquoise-dark">
                          {r.badge}
                        </span>
                      )}
                      {groomsByPet?.get(r.pet_id) && <GroomTodayChip groom={groomsByPet.get(r.pet_id)!} />}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <Link
                      to={`/admin/customers/${r.customer_id}`}
                      className="text-muted-foreground hover:text-sk-coral-dark hover:underline underline-offset-2"
                    >
                      {r.customer_name || "—"}
                    </Link>
                  </td>
                  <td className="px-4 py-3 hidden md:table-cell text-muted-foreground">
                    {r.plan_name || "—"}
                  </td>
                  <td className="px-4 py-3">
                    <DaycarePaymentChip tenantId={tenantId} customerId={r.customer_id} payment={paymentByCustomer[r.customer_id]} compact />
                  </td>
                  <td className="px-4 py-3">
                    <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium ${meta.className}`}>
                      {meta.label}
                    </span>
                  </td>
                  <td className="px-4 py-3 hidden sm:table-cell text-xs text-muted-foreground whitespace-nowrap">
                    {fmtTime(r.attendance?.checked_in_at ?? null)} · {fmtTime(r.attendance?.checked_out_at ?? null)}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-2">
                      {r.mode === "expected" && (
                        <>
                          <button
                            disabled={busy}
                            onClick={() => setStatus(r, "checked_in")}
                            className="inline-flex items-center gap-1 rounded-lg bg-sk-green px-2.5 py-1.5 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-50"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" /> <span className="hidden sm:inline">Check in</span>
                          </button>
                          <button
                            disabled={busy}
                            onClick={() => setStatus(r, "not_arrived")}
                            className="inline-flex items-center gap-1 rounded-lg border border-border bg-white px-2.5 py-1.5 text-xs font-medium hover:bg-sk-surface-muted disabled:opacity-50"
                          >
                            <XCircle className="h-3.5 w-3.5" /> <span className="hidden sm:inline">No-show</span>
                          </button>
                        </>
                      )}
                      {r.mode === "checked_in" && (
                        <button
                          disabled={busy}
                          onClick={() => setStatus(r, "checked_out")}
                          className="inline-flex items-center gap-1 rounded-lg bg-sk-coral px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-sk-coral-dark disabled:opacity-50"
                        >
                          <LogOut className="h-3.5 w-3.5" /> <span className="hidden sm:inline">Check out</span>
                        </button>
                      )}
                      {r.mode !== "history" && onAddGroom && !groomsByPet?.get(r.pet_id) && (
                        <AddGroomButton compact onClick={() => onAddGroom(r.pet_id, r.customer_id)} />
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}