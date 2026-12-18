import { useMemo } from "react";
import { fmtTime, usePetAlerts, useVanSheet } from "./queries";
import { downloadSheetPdf, PdfButton, pdfDay } from "./sheetPdf";
import { AlertChips, EmptyState, Sheet, TABLE, TD, TH, Tick } from "./sheetUi";
import { familyStopRows } from "@/features/mobileVans/familyStops";
import { GroomingJobCardsButton } from "./GroomingJobCardsButton";
import { mobileGroomingCardJobs } from "./jobCardsPdf";

/** Mobile van route sheet: stops in order with address, access notes and sign-off. */
export function VanRunSheet({
  tenantId,
  day,
  dayLabel,
  showPhone,
}: {
  tenantId: string | null;
  day: Date;
  dayLabel: string;
  showPhone: boolean;
}) {
  const q = useVanSheet(tenantId, day);
  const stops = q.data ?? [];
  const petIds = useMemo(() => stops.flatMap((s) => s.pets.map((p) => p.id)), [stops]);
  const alerts = usePetAlerts(tenantId, petIds).data ?? {};

  const byVan = useMemo(() => {
    const m = new Map<string, typeof stops>();
    for (const s of stops) {
      const list = m.get(s.van) ?? [];
      list.push(s);
      m.set(s.van, list);
    }
    return [...m.entries()].sort((a, b) => a[0].localeCompare(b[0])).map(([van, list]) => {
      const rows = familyStopRows(list);
      return { van, rows, cardJobs: mobileGroomingCardJobs(list), dogCount: list.reduce((n, s) => n + s.pets.length, 0),
        stopCount: rows.filter((r) => r.numberLabel).length };
    });
  }, [stops]);

  if (!stops.length) {
    return (
      <Sheet title="Mobile van route" subtitle={dayLabel}>
        <EmptyState what="the mobile vans" />
      </Sheet>
    );
  }

  const pdf = () => downloadSheetPdf({
    title: "Van route", subtitle: dayLabel, landscape: true, fileName: `van-routes-${pdfDay(day)}.pdf`,
    total: { value: stops.reduce((n, s) => n + s.pets.length, 0), label: "dogs", sub: `${byVan.length} van${byVan.length === 1 ? "" : "s"}` },
    sections: byVan.map(({van, rows, dogCount, stopCount}) => ({
      heading: `Van route · ${van}`,
      counts: `${dogCount} dogs · ${stopCount} stops    Driver: ______________`,
      columns: [{ label: "#", width: 10, big: true }, { label: "Time", width: 16 }, { label: "Dog & breed", width: 48 }, { label: "Owner", width: 40 }, { label: "Address & access" }, { label: "Service", width: 45 }, { label: "Arrived / Done", width: 28 }],
      rows: rows.map(({appointment: s, numberLabel}) => [numberLabel, fmtTime(s.start_at),
        s.pets.map((p) => [p.name ?? "Pet", p.breed ? `(${p.breed})` : "", (alerts[p.id]?.alerts ?? []).join(", ")].filter(Boolean).join(" ")).join("\n"),
        `${s.customer_name}${showPhone && s.customer_mobile ? `\n${s.customer_mobile}` : ""}`,
        [s.address, s.access_notes].filter(Boolean).join("\n"),
        [s.package_name ?? "—", s.notes].filter(Boolean).join("\n"), "[  ]   [  ]"]),
      footer: "Km start: __________   Km end: __________   Driver signature: ______________________",
    })),
  });

  return (
    <>
      <PdfButton onClick={pdf} />
      <div className="mb-3 print:hidden">
        <p className="mb-2 text-sm text-muted-foreground">Job cards: print single-sided A4 landscape, cut the whole stack in half, then place the left pile above the right pile.</p>
        {byVan.map(({ van, cardJobs }) => (
          <GroomingJobCardsButton key={van} tenantId={tenantId} jobs={cardJobs} day={day}
            waitingNumbers={new Map()} alerts={alerts} van={van} />
        ))}
      </div>
      {byVan.map(({van, rows, dogCount, stopCount}) => (
        <Sheet
          key={van}
          title={`Van route · ${van}`}
          subtitle={dayLabel}
          meta={
            <>
              <div><span className="text-lg font-black">{dogCount} dogs</span> · {stopCount} stops</div>
              <div>Driver: ______________</div>
            </>
          }
        >
          <table className={TABLE}>
            <thead>
              <tr>
                <th className={TH} style={{ width: "5%" }}>#</th>
                <th className={TH} style={{ width: "9%" }}>Time</th>
                <th className={TH} style={{ width: "20%" }}>Dog / owner</th>
                <th className={TH}>Address &amp; access</th>
                <th className={TH} style={{ width: "16%" }}>Service</th>
                <th className={TH} style={{ width: "16%" }}>Arrived · Done</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(({appointment: s, numberLabel}) => (
                <tr key={s.id} className="break-inside-avoid">
                  <td className={TD}><span className="text-xl font-black">{numberLabel}</span></td>
                  <td className={TD}><span className="font-bold">{fmtTime(s.start_at)}</span></td>
                  <td className={TD}>
                    {s.pets.map((p) => (
                      <div key={p.id} className="font-bold">
                        {p.name}
                        {p.breed && <span className="ml-1 text-xs font-normal print:text-[8pt]">({p.breed})</span>}
                        <AlertChips alerts={alerts[p.id]?.alerts ?? []} />
                      </div>
                    ))}
                    <div className="text-xs print:text-[8pt]">
                      {s.customer_name}
                      {showPhone && s.customer_mobile ? ` · ${s.customer_mobile}` : ""}
                    </div>
                  </td>
                  <td className={TD}>
                    <div className="font-semibold">{s.address}</div>
                    {s.access_notes && <div className="text-xs print:text-[8pt]">{s.access_notes}</div>}
                  </td>
                  <td className={TD}>
                    <div>{s.package_name ?? "—"}</div>
                    {s.notes && <div className="text-xs print:text-[8pt]">{s.notes}</div>}
                  </td>
                  <td className={TD}>
                    <div className="flex flex-wrap gap-2">
                      <Tick label="Arr" />
                      <Tick label="Done" />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-3 text-[11px] font-semibold uppercase tracking-wide print:text-[8pt]">
            Km start: __________ Km end: __________ Driver signature: ______________________
          </p>
        </Sheet>
      ))}
    </>
  );
}
