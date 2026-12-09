import { useBookingPeekClick } from "@/features/bookings/BookingPeek";
/**
 * In-house grooming day diary — one lane per groomer.
 *
 * Staff drag an appointment between lanes to change groomer and up/down to change
 * the time (15-minute snap). Clashes on the target groomer are refused; drops
 * outside that groomer's working hours ask for confirmation first.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { AlertTriangle, EyeOff, Eye, Link2 } from "lucide-react";
import { useCurrentTenant } from "@/lib/tenant/TenantContext";
import { useGroomers, type ResourceRow } from "@/features/settings/resourceQueries";
import { useGroomingPackages } from "@/features/settings/groomingRateCardQueries";
import { useConfirm } from "@/components/ui/confirm-dialog";
import { BookingStatusChip } from "@/features/bookings/statusMeta";
import { PaymentChip, PaymentFlagsProvider } from "@/features/shared/payments/paymentFlags";
import { BookingFormModal } from "@/features/bookings/BookingFormModal";
import { useGroomingBoardBookings, useRescheduleGrooming, type GroomingBoardCard } from "./queries";
import { groomDayNumbers } from "./dayNumbers";
import { InDaycareChip, useDaycarePetIdsForDay } from "./daycareLink";
import { HotelGuestChip } from "./hotelGuest";
import { useGroomingPrefsStates } from "./instructions/prefsQueries";
import { GroomingPrefsChip } from "./instructions/GroomingPrefsChip";
import { BookingGroomingPrefsDialog } from "./instructions/BookingGroomingPrefsDialog";

// 2 px per minute = 120 px per hour, so a 30-minute groom gets a ~58 px card —
// tall enough for pet name, time, package and status chips without clipping.
const PX_PER_MIN = 2;
// A card this tall can fit the status / payment / preferences chip row.
const CHIP_ROW_MIN_HEIGHT = 52;
const SNAP = 15;
const FALLBACK_COLOUR = "#F97362";
const HIDDEN_KEY = "sk.grooming.diary.hiddenGroomers";

function hhmmToMinutes(v: string | null | undefined, fallback: number) {
  if (!v) return fallback;
  const [h, m] = v.split(":").map(Number);
  if (Number.isNaN(h)) return fallback;
  return h * 60 + (m || 0);
}
function minutesToLabel(mins: number) {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}
function minutesOfDay(iso: string | null) {
  if (!iso) return null;
  const d = new Date(iso);
  return d.getHours() * 60 + d.getMinutes();
}
function cardMinutes(card: GroomingBoardCard, packageMinutes: Map<string, number>) {
  const detail = card.details?.duration_minutes;
  if (detail) return Number(detail);
  if (card.start_at && card.end_at) {
    const mins = Math.round((new Date(card.end_at).getTime() - new Date(card.start_at).getTime()) / 60000);
    if (mins > 0) return mins;
  }
  const pkg = card.details?.package_id ? packageMinutes.get(card.details.package_id) : null;
  return pkg ?? 60;
}

interface DragPayload { id: string; grabOffsetMin: number }

export function GroomingDiary({ day }: { day: Date }) {
  const peek = useBookingPeekClick();
  const { tenant } = useCurrentTenant();
  const tenantId = tenant?.id ?? null;
  const confirm = useConfirm();

  const bookingsQ = useGroomingBoardBookings({ tenantId, day });
  const daycarePetIds = useDaycarePetIdsForDay(tenantId, day);
  const groomersQ = useGroomers(tenantId, { activeOnly: true });
  const packagesQ = useGroomingPackages(tenantId, { activeOnly: true });
  const reschedule = useRescheduleGrooming(tenantId ?? "");

  const dragRef = useRef<DragPayload | null>(null);
  const [hidden, setHidden] = useState<string[]>(() => {
    try { return JSON.parse(localStorage.getItem(HIDDEN_KEY) ?? "[]"); } catch { return []; }
  });
  useEffect(() => { localStorage.setItem(HIDDEN_KEY, JSON.stringify(hidden)); }, [hidden]);

  const packageMinutes = useMemo(() => {
    const m = new Map<string, number>();
    for (const p of packagesQ.data ?? []) m.set(p.id, Number(p.expected_minutes) || 60);
    return m;
  }, [packagesQ.data]);
  const packageNames = useMemo(() => {
    const m = new Map<string, string>();
    for (const p of packagesQ.data ?? []) m.set(p.id, p.name);
    return m;
  }, [packagesQ.data]);

  const groomers = (groomersQ.data ?? []) as ResourceRow[];
  const visibleGroomers = groomers.filter((g) => !hidden.includes(g.id));

  const cards = bookingsQ.data ?? [];
  const linkKind = (c: (typeof cards)[number]) =>
    c.parent_booking_id ? "hotel" : c.pets.some((p) => daycarePetIds.has(p.id)) ? "daycare" : null;
  const linkTint = (c: (typeof cards)[number]) =>
    linkKind(c) === "hotel" ? "bg-sk-turquoise-soft" : linkKind(c) === "daycare" ? "bg-sk-green-soft" : "bg-white";
  // Hotel and daycare dogs are already on site, so they lead the unassigned strip.
  const unassigned = cards
    .filter((c) => !c.resource_id)
    .sort((a, b) => (linkKind(a) ? 0 : 1) - (linkKind(b) ? 0 : 1));
  const dayNums = useMemo(
    () => groomDayNumbers(cards.map((c) => ({ id: c.id, customer_id: c.customer?.id ?? null, waiting_number: c.waiting_number, start_at: c.start_at, station: c.resource?.name ?? "Unassigned", pets: c.pets }))),
    [cards],
  );
  const prefs = useGroomingPrefsStates(
    useMemo(() => cards.map((c) => ({ id: c.id, petIds: c.pets.map((p) => p.id) })), [cards]),
  );
  const [prefsCard, setPrefsCard] = useState<GroomingBoardCard | null>(null);
  const [newSlot, setNewSlot] = useState<{ startIso: string; resourceId: string } | null>(null);
  const [onlyMissingPrefs, setOnlyMissingPrefs] = useState(false);
  const [hoverCard, setHoverCard] = useState<string | null>(null);
  const isMissing = (c: GroomingBoardCard) =>
    !prefs.isLoading && prefs.forBooking(c.id, c.pets.map((p) => p.id)) === "missing";

  const openMin = groomers.length
    ? Math.min(...groomers.map((g) => hhmmToMinutes(g.workday_start, 8 * 60)))
    : 8 * 60;
  const closeMin = groomers.length
    ? Math.max(...groomers.map((g) => hhmmToMinutes(g.workday_end, 17 * 60)))
    : 17 * 60;
  const spanMin = Math.max(60, closeMin - openMin);
  const gridHeight = spanMin * PX_PER_MIN;

  const hourMarks = useMemo(() => {
    const out: number[] = [];
    for (let m = Math.ceil(openMin / 60) * 60; m <= closeMin; m += 60) out.push(m);
    return out;
  }, [openMin, closeMin]);

  function cardsFor(resourceId: string) {
    return cards.filter(
      (c) => c.resource_id === resourceId && (!onlyMissingPrefs || isMissing(c)),
    );
  }

  async function handleDrop(groomer: ResourceRow, clientY: number, laneTop: number) {
    const payload = dragRef.current;
    dragRef.current = null;
    if (!payload) return;
    const card = cards.find((c) => c.id === payload.id);
    if (!card) return;

    const duration = cardMinutes(card, packageMinutes);
    const rawMin = (clientY - laneTop) / PX_PER_MIN + openMin - payload.grabOffsetMin;
    let startMin = Math.round(rawMin / SNAP) * SNAP;
    startMin = Math.max(openMin, Math.min(startMin, closeMin - SNAP));

    const gStart = hhmmToMinutes(groomer.workday_start, 8 * 60);
    const gEnd = hhmmToMinutes(groomer.workday_end, 17 * 60);

    // Clash check on the target groomer.
    const clash = cardsFor(groomer.id)
      .filter((c) => c.id !== card.id)
      .find((c) => {
        const s = minutesOfDay(c.start_at);
        if (s == null) return false;
        const e = s + cardMinutes(c, packageMinutes);
        return s < startMin + duration && e > startMin;
      });
    if (clash) {
      toast.error(
        `${groomer.name} is busy then — ${clash.pets[0]?.name ?? clash.booking_number} at ${minutesToLabel(minutesOfDay(clash.start_at) ?? 0)}`,
      );
      return;
    }

    if (startMin < gStart || startMin + duration > gEnd) {
      const ok = await confirm({
        title: "Outside working hours",
        description: `${groomer.name} works ${minutesToLabel(gStart)}–${minutesToLabel(gEnd)}. Book ${minutesToLabel(startMin)}–${minutesToLabel(startMin + duration)} anyway?`,
        confirmLabel: "Book anyway",
      });
      if (!ok) return;
    }

    const start = new Date(day);
    start.setHours(0, 0, 0, 0);
    start.setMinutes(startMin);
    const end = new Date(start.getTime() + duration * 60000);

    try {
      await reschedule.mutateAsync({ bookingId: card.id, resourceId: groomer.id, start, end });
      toast.success(`${card.pets[0]?.name ?? card.booking_number} → ${groomer.name} at ${minutesToLabel(startMin)}`);
    } catch (err: any) {
      toast.error(err?.message ?? "Could not move that appointment");
    }
  }

  async function handleUnassign() {
    const payload = dragRef.current;
    dragRef.current = null;
    if (!payload) return;
    const card = cards.find((c) => c.id === payload.id);
    if (!card || !card.resource_id || !card.start_at) return;
    const duration = cardMinutes(card, packageMinutes);
    const start = new Date(card.start_at);
    try {
      await reschedule.mutateAsync({
        bookingId: card.id,
        resourceId: null,
        start,
        end: new Date(start.getTime() + duration * 60000),
      });
      toast.success("Moved back to unassigned");
    } catch (err: any) {
      toast.error(err?.message ?? "Could not unassign");
    }
  }

  /** Click an empty spot in a groomer's lane to start a booking at that time. */
  function handleLaneClick(groomer: ResourceRow, clientY: number, laneTop: number) {
    const rawMin = (clientY - laneTop) / PX_PER_MIN + openMin;
    let startMin = Math.round(rawMin / SNAP) * SNAP;
    startMin = Math.max(openMin, Math.min(startMin, closeMin - SNAP));
    const start = new Date(day);
    start.setHours(0, 0, 0, 0);
    start.setMinutes(startMin);
    setNewSlot({ startIso: start.toISOString(), resourceId: groomer.id });
  }

  if (groomersQ.isLoading || bookingsQ.isLoading) {
    return <div className="rounded-2xl border border-dashed border-border p-10 text-center text-sm text-muted-foreground">Loading diary…</div>;
  }
  if (groomers.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-border p-10 text-center text-sm text-muted-foreground">
        No groomers set up yet — add them under Settings → Groomers.
      </div>
    );
  }

  return (
    <PaymentFlagsProvider bookingIds={cards.map((c) => c.id)}>
      <div className="space-y-4">
        {newSlot && tenantId && (
          <BookingFormModal
            tenantId={tenantId}
            prefill={{
              service_type: "grooming_inhouse",
              resource_id: newSlot.resourceId,
              start_at: newSlot.startIso,
            }}
            onClose={() => setNewSlot(null)}
            onSaved={() => setNewSlot(null)}
          />
        )}

        {prefsCard && tenantId && (
          <BookingGroomingPrefsDialog
            open
            tenantId={tenantId}
            bookingId={prefsCard.id}
            petId={prefsCard.pets[0]?.id ?? null}
            petName={prefsCard.pets[0]?.name}
            customerId={prefsCard.customer?.id ?? null}
            onClose={() => setPrefsCard(null)}
          />
        )}

        {/* Unassigned strip */}
        <div
          aria-label="Unassigned grooming bookings"
          className={unassigned.length ? "rounded-lg border-2 border-sk-orange/50 bg-sk-orange-soft p-3" : "rounded-lg border border-dashed border-border px-3 py-2"}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => { e.preventDefault(); void handleUnassign(); }}
        >
          <div className="flex items-center gap-1.5 text-xs font-semibold text-sk-orange">
            <AlertTriangle className="h-3.5 w-3.5" /> Unassigned ({unassigned.length})
            <span className="ml-auto flex items-center gap-3 font-medium text-muted-foreground">
              <span className="inline-flex items-center gap-1"><span className="h-3 w-3 rounded border border-border bg-sk-turquoise-soft" /> Hotel guest</span>
              <span className="inline-flex items-center gap-1"><span className="h-3 w-3 rounded border border-border bg-sk-green-soft" /> In daycare</span>
              <span className="inline-flex items-center gap-1"><span className="h-3 w-3 rounded border border-border bg-white" /> Client drop-off</span>
            </span>
          </div>
          {unassigned.length === 0 ? (
            <p className="text-xs text-muted-foreground">
              All appointments assigned.
            </p>
          ) : (
            <div className="mt-2 flex flex-wrap gap-2">
              {unassigned.map((c) => (
                <Link
                  key={c.id}
                  to={`/admin/bookings/${c.id}`}
                          onClick={peek(c.id)}
                  state={{ from: "/admin/grooming" }}
                  draggable
                  onDragStart={(e) => {
                    dragRef.current = { id: c.id, grabOffsetMin: 0 };
                    e.dataTransfer.setData("text/plain", c.id);
                    e.dataTransfer.effectAllowed = "move";
                  }}
                  className={`cursor-grab rounded-lg border border-border px-3 py-2 text-xs shadow-sm active:cursor-grabbing ${linkTint(c)}`}
                >
                  <div className="font-semibold">{c.pets.map((p) => p.name).filter(Boolean).join(", ") || c.booking_number}</div>
                  <div className="font-medium">{c.customer?.full_name}</div>
                  <div className="text-muted-foreground">
                    {c.start_at ? minutesToLabel(minutesOfDay(c.start_at) ?? 0) : "—"} · {cardMinutes(c, packageMinutes)} min
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-1">
                    <BookingStatusChip status={c.status} />
                    <HotelGuestChip parentBookingId={c.parent_booking_id} status={c.status} />
                    {linkKind(c) === "daycare" && <InDaycareChip status={c.status} />}
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Preferences outstanding worklist */}
        {!prefs.isLoading && (
          <div className="flex flex-wrap items-center gap-2 rounded-xl border border-border bg-white px-3 py-2 text-xs">
            {prefs.missingCount === 0 ? (
              <span className="text-muted-foreground">
                Every groom today has grooming preferences.
              </span>
            ) : (
              <>
                <span className="inline-flex items-center gap-1 font-semibold text-sk-orange">
                  <AlertTriangle className="h-3.5 w-3.5" />
                  {prefs.missingCount} groom{prefs.missingCount === 1 ? "" : "s"} without preferences
                </span>
                <button
                  type="button"
                  onClick={() => setOnlyMissingPrefs((v) => !v)}
                  className={
                    "rounded-full border px-3 py-1 font-medium " +
                    (onlyMissingPrefs ? "border-sk-coral bg-sk-coral text-white" : "border-border bg-white hover:bg-muted")
                  }
                >
                  {onlyMissingPrefs ? "Showing only these" : "Show only these"}
                </button>
              </>
            )}
          </div>
        )}

        {/* Hidden-groomer chips */}
        <div className="flex flex-wrap items-center gap-2">
          {groomers.map((g) => {
            const isHidden = hidden.includes(g.id);
            return (
              <button
                key={g.id}
                type="button"
                onClick={() => setHidden((prev) => (isHidden ? prev.filter((id) => id !== g.id) : [...prev, g.id]))}
                className={
                  "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors " +
                  (isHidden ? "border-border bg-muted text-muted-foreground" : "border-border bg-white")
                }
              >
                <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: g.colour ?? FALLBACK_COLOUR }} />
                {g.name}
                {isHidden ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
              </button>
            );
          })}
        </div>

        <div className="overflow-x-auto rounded-2xl border border-border bg-white p-3">
          <div className="flex min-w-[720px] gap-2 pb-12">
            {/* Time gutter */}
            <div className="w-14 shrink-0 pt-9">
              <div className="relative" style={{ height: gridHeight }}>
                {hourMarks.map((m) => (
                  <div
                    key={m}
                    className="absolute -translate-y-1/2 text-[11px] text-muted-foreground"
                    style={{ top: (m - openMin) * PX_PER_MIN }}
                  >
                    {minutesToLabel(m)}
                  </div>
                ))}
              </div>
            </div>

            {visibleGroomers.map((g) => {
              const laneCards = cardsFor(g.id);
              const bookedMin = laneCards.reduce((s, c) => s + cardMinutes(c, packageMinutes), 0);
              const availableMin = Math.max(
                60,
                hhmmToMinutes(g.workday_end, 17 * 60) - hhmmToMinutes(g.workday_start, 8 * 60),
              );
              const load = Math.min(100, Math.round((bookedMin / availableMin) * 100));
              const colour = g.colour ?? FALLBACK_COLOUR;
              return (
                <div key={g.id} className="min-w-[150px] flex-1">
                  <div className="mb-1 px-1">
                    <div className="flex items-center gap-1.5 text-sm font-semibold">
                      <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: colour }} />
                      <span className="truncate">{g.name}</span>
                    </div>
                    <div className="text-[11px] text-muted-foreground">
                      {laneCards.length} dog{laneCards.length === 1 ? "" : "s"} · {bookedMin}/{availableMin} min
                    </div>
                    <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-muted">
                      <div className="h-full rounded-full" style={{ width: `${load}%`, backgroundColor: colour }} />
                    </div>
                  </div>

                  <div
                    className="relative cursor-copy rounded-lg border border-border bg-sk-surface-muted/50 hover:bg-sk-surface-muted"
                    title={`Click an empty slot to book with ${g.name}`}
                    style={{ height: gridHeight }}
                    onClick={(e) => {
                      if (e.target !== e.currentTarget) return;
                      const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
                      handleLaneClick(g, e.clientY, rect.top);
                    }}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => {
                      e.preventDefault();
                      const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
                      void handleDrop(g, e.clientY, rect.top);
                    }}
                  >
                    {hourMarks.map((m) => (
                      <div
                        key={m}
                        className="pointer-events-none absolute inset-x-0 border-t border-border/70"
                        style={{ top: (m - openMin) * PX_PER_MIN }}
                      />
                    ))}

                    {laneCards.map((c) => {
                      const startMin = minutesOfDay(c.start_at);
                      if (startMin == null) return null;
                      const dur = cardMinutes(c, packageMinutes);
                      const pkgName = c.details?.package_id ? packageNames.get(c.details.package_id) : null;
                      const cardH = Math.max(34, dur * PX_PER_MIN - 2);
                      const showChips = cardH >= CHIP_ROW_MIN_HEIGHT;
                      const expanded = hoverCard === c.id;
                      const summary = [
                        c.pets.map((p) => p.name).join(", ") || c.booking_number,
                        `${minutesToLabel(startMin)}–${minutesToLabel(startMin + dur)}`,
                        pkgName,
                        c.status,
                        c.parent_booking_id ? (c.status === "ready" ? "Return to hotel" : "Hotel guest · hotel booking bill") : null,
                        c.shift_note,
                      ].filter(Boolean).join(" · ");
                      return (
                        <Link
                          key={c.id}
                          to={`/admin/bookings/${c.id}`}
                          onClick={peek(c.id)}
                          state={{ from: "/admin/grooming" }}
                          title={summary}
                          onMouseEnter={() => setHoverCard(c.id)}
                          onMouseLeave={() => setHoverCard((cur) => (cur === c.id ? null : cur))}
                          draggable
                          onDragStart={(e) => {
                            const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
                            dragRef.current = { id: c.id, grabOffsetMin: (e.clientY - rect.top) / PX_PER_MIN };
                            e.dataTransfer.setData("text/plain", c.id);
                            e.dataTransfer.effectAllowed = "move";
                          }}
                          className={`absolute inset-x-1 cursor-grab overflow-hidden rounded-lg border p-1.5 ${linkTint(c)} text-[11px] shadow-sm transition-shadow hover:shadow-lg active:cursor-grabbing`}
                          style={{
                            top: (startMin - openMin) * PX_PER_MIN,
                            height: expanded ? undefined : cardH,
                            minHeight: cardH,
                            zIndex: expanded ? 30 : 1,
                            borderColor: colour,
                            borderLeftWidth: 4,
                          }}
                        >
                          <div className="flex items-center gap-1 font-semibold">
                            {c.pets.map((p) => (
                              <span key={p.id} className="grid h-5 min-w-5 shrink-0 place-items-center rounded bg-foreground px-1 text-xs font-black text-background tabular-nums">
                                {dayNums.get(`${c.id}:${p.id}`)}
                              </span>
                            ))}
                            <span className="truncate">{c.pets[0]?.name ?? "Pet"}</span>
                            {c.booking_group_id && <Link2 className="h-3 w-3 shrink-0 text-muted-foreground" />}
                            <HotelGuestChip parentBookingId={c.parent_booking_id} status={c.status} iconOnly />
                            {!c.parent_booking_id && c.pets.some((p) => daycarePetIds.has(p.id)) && <InDaycareChip status={c.status} />}
                          </div>
                          {c.customer?.full_name && (
                            <div className="truncate font-semibold text-foreground/80">{c.customer.full_name}</div>
                          )}
                          <div className="truncate text-muted-foreground">
                            {minutesToLabel(startMin)}–{minutesToLabel(startMin + dur)}
                            {pkgName ? ` · ${pkgName}` : ""}
                          </div>
                          {c.shift_note && (
                            <div className="mt-0.5 truncate rounded bg-sk-orange-soft px-1 font-semibold text-sk-orange" title={c.shift_note}>
                              📌 {c.shift_note}
                            </div>
                          )}
                          {showChips && (
                            <div className="mt-1 flex flex-wrap items-center gap-1">
                              <BookingStatusChip status={c.status} />
                              <HotelGuestChip parentBookingId={c.parent_booking_id} status={c.status} />
                              <PaymentChip bookingId={c.id} />
                              {!prefs.isLoading && (
                                <GroomingPrefsChip
                                  state={prefs.forBooking(c.id, c.pets.map((p) => p.id))}
                                  onClick={() => setPrefsCard(c)}
                                  compact
                                />
                              )}
                            </div>
                          )}
                          {!showChips && isMissing(c) && (
                            <div className="mt-0.5">
                              <GroomingPrefsChip state="missing" onClick={() => setPrefsCard(c)} compact />
                            </div>
                          )}
                        </Link>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>


      </div>
    </PaymentFlagsProvider>
  );
}