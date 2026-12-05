import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, RefreshCw } from "lucide-react";
import { Link } from "react-router-dom";
import { Scissors, LayoutGrid, List, Hotel, LogIn, LogOut } from "lucide-react";
import { HotelListView } from "./HotelListView";
import { AppHeader } from "@/components/layout/AppHeader";
import { useHotelGroomPendingCount } from "@/features/hotelGrooming/queries";
import { BookingFormModal } from "@/features/bookings/BookingFormModal";
import { useCurrentUser, useCurrentTenant } from "@/lib/tenant/TenantContext";
import { OccupancyGrid } from "./OccupancyGrid";
import { Button } from "@/components/ui/button";
import { HotelReviewNotice } from "./HotelReviewNotice";
import { InvoiceHandoffButton } from "./InvoiceHandoffButton";
import { useHotelReviewCounts } from "./useHotelReviewCounts";
import { TodayPanel } from "./TodayPanel";
import { PaperworkAlertsBanner } from "./PaperworkAlerts";
import { useHotelBookingsInWindow, useHotelQuotesInWindow, useHotelResources } from "./queries";
import { hotelListRange, hotelTodayRows } from "./hotelListScope";

function startOfDay(d: Date) { const c = new Date(d); c.setHours(0,0,0,0); return c; }
function addDays(d: Date, n: number) { const c = new Date(d); c.setDate(c.getDate() + n); return c; }
function fmtDay(d: Date) {
  return d.toLocaleDateString("en-ZA", { day: "2-digit", month: "short", year: "numeric" });
}

const WINDOW_DAYS = 14;

export default function HotelBoardPage() {
  const { tenant } = useCurrentTenant();
  const { hasPermission } = useCurrentUser();
  const [trialOpen, setTrialOpen] = useState(false);
  const [stayOpen, setStayOpen] = useState(false);
  const tenantId = tenant?.id ?? null;
  const groomQ = useHotelGroomPendingCount(tenantId);
  const reviewCounts = useHotelReviewCounts(tenantId);
  const [anchor, setAnchor] = useState<Date>(() => startOfDay(new Date()));

  const windowStart = anchor;
  const windowEnd = addDays(anchor, WINDOW_DAYS);

  const resourcesQ = useHotelResources(tenantId);
  const bookingsQ = useHotelBookingsInWindow({ tenantId, windowStart, windowEnd });
  const quotesQ = useHotelQuotesInWindow({ tenantId, windowStart, windowEnd });
  const todayRange = hotelListRange("today", new Date());
  const todayStart = new Date(todayRange.start);
  const todayEnd = new Date(todayRange.end);
  const todayBookingsQ = useHotelBookingsInWindow({ tenantId, windowStart: todayStart, windowEnd: todayEnd });
  const todayQuotesQ = useHotelQuotesInWindow({ tenantId, windowStart: todayStart, windowEnd: addDays(todayStart, 7) });

  const [view, setViewState] = useState<"grid" | "list">(() => (localStorage.getItem("sk.hotel.view") === "list" ? "list" : "grid"));
  const setView = (v: "grid" | "list") => { setViewState(v); localStorage.setItem("sk.hotel.view", v); };
  const [showQuotes, setShowQuotes] = useState(true);
  const [showUnpaid, setShowUnpaid] = useState(true);
  const [showCancelled, setShowCancelled] = useState(false);

  const visibleBookings = useMemo(() => {
    const rows = bookingsQ.data ?? [];
    return rows.filter((b) => {
      if (!showCancelled && (b.status === "cancelled" || b.status === "no_show")) return false;
      if (!showUnpaid && (b.status === "pending_payment" || b.status === "requested")) return false;
      return true;
    });
  }, [bookingsQ.data, showCancelled, showUnpaid]);

  const today = todayStart;
  const todayRows = hotelTodayRows(todayBookingsQ.data ?? [], today);
  const todayStats = [
    { label: "Pets in-house", count: todayRows.inHouse.reduce((sum, b) => sum + Math.max(1, b.pets.length), 0), Icon: Hotel, tone: "text-sk-orange" },
    { label: "Arrivals today", count: todayRows.arrivals.length, Icon: LogIn, tone: "text-sk-green" },
    { label: "Departures today", count: todayRows.departures.length, Icon: LogOut, tone: "text-sk-turquoise" },
  ];


  return (
    <>
      <AppHeader
        title="Dog & Cat Hotel"
        subtitle="Occupancy across kennels, runs and cattery pens."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {hasPermission("bookings.create") && <Button onClick={() => setStayOpen(true)}>+ New hotel stay</Button>}
            {hasPermission("bookings.create") && <Button variant="outline" onClick={() => setTrialOpen(true)}>Book trial day</Button>}
            <Button variant="outline" asChild><Link to="/admin/hotel-cattery/pipeline">Pipeline & approvals{reviewCounts.data?.total ? ` (${reviewCounts.data.total})` : ""}</Link></Button>
            <InvoiceHandoffButton tenantId={tenantId} />
            <Link
              to="/admin/hotel-cattery/grooms"
              className="inline-flex h-9 items-center gap-2 rounded-lg border border-border bg-white px-3 text-sm font-medium hover:bg-sk-surface-muted"
            >
              <Scissors className="h-4 w-4" /> Grooms to schedule
              {(groomQ.data ?? 0) > 0 && (
                <span className="rounded-full bg-sk-orange px-1.5 text-[11px] font-semibold text-white">
                  {groomQ.data}
                </span>
              )}
            </Link>
            {view === "grid" && <><button
              onClick={() => setAnchor(startOfDay(new Date()))}
              className="h-9 rounded-lg border border-border bg-white px-3 text-sm font-medium hover:bg-sk-surface-muted"
            >
              Today
            </button>
            <div className="inline-flex overflow-hidden rounded-lg border border-border bg-white">
              <button onClick={() => setAnchor((d) => addDays(d, -7))} className="grid h-9 w-9 place-items-center hover:bg-sk-surface-muted" title="Back 7 days">
                <ChevronLeft className="h-4 w-4" />
              </button>
              <div className="grid h-9 min-w-[260px] place-items-center border-x border-border px-3 text-sm font-semibold">
                {fmtDay(windowStart)} → {fmtDay(addDays(windowEnd, -1))}
              </div>
              <button onClick={() => setAnchor((d) => addDays(d, 7))} className="grid h-9 w-9 place-items-center hover:bg-sk-surface-muted" title="Forward 7 days">
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
            <button
              onClick={() => setAnchor((d) => new Date(d))}
              title="Refresh"
              className="grid h-9 w-9 place-items-center rounded-lg border border-border bg-white hover:bg-sk-surface-muted"
            >
              <RefreshCw className="h-4 w-4" />
            </button></>}
          </div>
        }
      />
      <div className="flex-1 space-y-6 p-6">
        <HotelReviewNotice tenantId={tenantId} />
        <PaperworkAlertsBanner tenantId={tenantId} />
        <div className="grid grid-cols-1 gap-3 border-y border-border py-3 sm:grid-cols-3" aria-label="Hotel today overview">
          {todayStats.map(({ label, count, Icon, tone }) => <div key={label} className="flex items-center gap-3"><Icon className={`h-5 w-5 shrink-0 ${tone}`} /><div className="text-2xl font-bold tabular-nums">{todayBookingsQ.isLoading || todayBookingsQ.isError ? "—" : count}</div><span className="text-sm font-medium text-muted-foreground">{label}</span></div>)}
          {todayBookingsQ.isError && <div className="text-sm text-destructive sm:col-span-3">Today's overview couldn't load. <Button variant="outline" size="sm" onClick={() => todayBookingsQ.refetch()}>Retry</Button></div>}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="mr-2 inline-flex overflow-hidden rounded-lg border border-border bg-card" role="group" aria-label="Hotel view">
            {([["grid", "Grid", LayoutGrid], ["list", "List", List]] as const).map(([v, l, Icon]) => (
              <Button variant="ghost" key={v} onClick={() => setView(v)} aria-pressed={view === v}
                className={`inline-flex h-8 items-center gap-1.5 rounded-none px-3 text-xs font-semibold ${view === v ? "bg-primary text-primary-foreground hover:bg-primary" : "text-muted-foreground hover:bg-muted"}`}>
                <Icon className="h-3.5 w-3.5" /> {l}
              </Button>
            ))}
          </div>
          <span className="text-xs font-medium text-muted-foreground">Show:</span>
          {([
            ["quotes", "Quotes (held dates)", showQuotes, setShowQuotes],
            ["unpaid", "Awaiting payment", showUnpaid, setShowUnpaid],
            ["cancelled", "Cancelled", showCancelled, setShowCancelled],
          ] as [string, string, boolean, (v: boolean) => void][]).map(([key, label, on, set]) => (
            <button
              key={key}
              onClick={() => set(!on)}
              className={`h-8 rounded-full border px-3 text-xs font-medium transition ${
                on
                  ? "border-sk-coral bg-sk-coral-soft text-sk-coral-dark"
                  : "border-border bg-white text-muted-foreground hover:bg-sk-surface-muted"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        {view === "list" ? <HotelListView tenantId={tenantId} showCancelled={showCancelled} /> : (
        <div className="grid min-w-0 gap-6 lg:grid-cols-[minmax(0,1fr)_320px] xl:grid-cols-[minmax(0,1fr)_360px]">
          <div className="min-w-0">
          <OccupancyGrid
            tenantId={tenantId}
            resources={resourcesQ.data ?? []}
            bookings={visibleBookings}
            quotes={showQuotes ? quotesQ.data ?? [] : []}
            windowStart={windowStart}
            windowDays={WINDOW_DAYS}
            loading={resourcesQ.isLoading || bookingsQ.isLoading}
          />
          </div>
          <div className="order-first min-w-0 lg:order-none">
          <TodayPanel
            tenantId={tenantId}
            bookings={todayBookingsQ.data ?? []}
            quotes={todayQuotesQ.data ?? []}
            resources={resourcesQ.data ?? []}
            today={today}
          />
          </div>
        </div>
        )}
      </div>

      {stayOpen && tenantId && <BookingFormModal tenantId={tenantId} prefill={{ service_type: "hotel_dog" }} onClose={() => setStayOpen(false)} onSaved={() => { setStayOpen(false); bookingsQ.refetch(); }} />}
      {trialOpen && tenantId && <BookingFormModal tenantId={tenantId} prefill={{ service_type: "daycare_assessment", notes_customer: "Hotel trial day" }} onClose={() => setTrialOpen(false)} onSaved={() => setTrialOpen(false)} />}
    </>
  );
}