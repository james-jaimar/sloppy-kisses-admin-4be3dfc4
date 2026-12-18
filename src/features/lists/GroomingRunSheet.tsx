import { useMemo, useState } from "react";
import { fmtTime, useGroomingBriefs, useGroomingSheet, usePetAlerts } from "./queries";
import { groomDayNumbers, groupGroomDayJobs } from "@/features/grooming/dayNumbers";
import { Link2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { downloadSheetPdf, PdfButton, pdfDay } from "./sheetPdf";
import { AlertChips, EmptyState, Sheet, TABLE, TD, TH, Tick } from "./sheetUi";
import { GroomingJobCardsButton } from "./GroomingJobCardsButton";

type Layout = "master" | "station";

/**
 * Grooming parlour sheets. Default is the Master Parlour Sheet: every station's
 * dogs on one family-grouped list, with handwritten boxes for whoever picks the dog
 * up (stations are capacity, not named groomers). Per-station pages stay available.
 */
export function GroomingRunSheet({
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
  const [layout, setLayout] = useState<Layout>("master");
  const q = useGroomingSheet(tenantId, day);
  const jobs = q.data ?? [];
  const petIds = useMemo(() => jobs.flatMap((j) => j.pets.map((p) => p.id)), [jobs]);
  const alerts = usePetAlerts(tenantId, petIds).data ?? {};
  const briefs = useGroomingBriefs(tenantId, jobs.map((j) => j.id)).data ?? {};

  const families = useMemo(
    () => groupGroomDayJobs(jobs.map((j) => ({ ...j, station: j.groomer })))
      .sort((a, b) => {
        const left = Math.min(...a.map(j => j.waiting_number ?? Infinity));
        const right = Math.min(...b.map(j => j.waiting_number ?? Infinity));
        return left === right ? 0 : left < right ? -1 : 1;
      }),
    [jobs],
  );
  const familyOrder = useMemo(() => families.flat(), [families]);
  const familySizes = useMemo(() => {
    const sizes = new Map<string, number>();
    for (const family of families) {
      const count = family.reduce((sum, j) => sum + j.pets.length, 0);
      for (const j of family) sizes.set(j.id, count);
    }
    return sizes;
  }, [families]);

  const nums = useMemo(
    () => groomDayNumbers(jobs.map((j) => ({ id: j.id, customer_id: j.customer_id, waiting_number: j.waiting_number, start_at: j.start_at, station: j.groomer, pets: j.pets }))),
    [jobs],
  );
  const petTotal = jobs.reduce((s, j) => s + j.pets.length, 0);

  const byStation = useMemo(() => {
    const m = new Map<string, typeof jobs>();
    for (const j of familyOrder) {
      const list = m.get(j.groomer) ?? [];
      list.push(j);
      m.set(j.groomer, list);
    }
    return [...m.entries()].sort((a, b) => a[0].localeCompare(b[0]));
  }, [familyOrder]);

  if (!jobs.length) {
    return (
      <Sheet title="Grooming parlour sheet" subtitle={dayLabel}>
        <EmptyState what="in-house grooming" />
      </Sheet>
    );
  }

  const petLine = (j: (typeof jobs)[number]) => j.pets.map((p) => [`#${nums.get(`${j.id}:${p.id}`) ?? "?"}`, p.name ?? "Pet", p.breed ? `(${p.breed})` : "", (alerts[p.id]?.alerts ?? []).join(", ")].filter(Boolean).join(" ")).join("\n");
  const owner = (j: (typeof jobs)[number]) => `${j.customer_name}${(familySizes.get(j.id) ?? 0) > 1 ? `\nFamily · ${familySizes.get(j.id)} dogs` : ""}${showPhone && j.customer_mobile ? `\n${j.customer_mobile}` : ""}`;
  const brief = (j: (typeof jobs)[number]) => [j.package_name ?? "—", ...(briefs[j.id] ?? []), j.notes, ...j.pets.map((p) => alerts[p.id]?.medical ? `Medical: ${alerts[p.id]?.medical}` : "")].filter(Boolean).join("\n");
  const time = (j: (typeof jobs)[number]) => `${fmtTime(j.start_at)}${j.duration_minutes ? `\n${j.duration_minutes} min` : ""}`;
  const pdf = () => layout === "master"
    ? downloadSheetPdf({
        title: "Master parlour sheet", subtitle: dayLabel, fileName: `parlour-sheet-${pdfDay(day)}.pdf`,
        total: { value: petTotal, label: "dogs", sub: `${jobs.length} appts` },
        sections: [{ columns: [{ label: "Time / station", width: 22 }, { label: "Dog / owner", width: 50 }, { label: "Service / brief", width: 60 }, { label: "Parlour record", width: 54 }],
          rows: familyOrder.map((j) => [`${time(j)}\n${j.groomer}`, `${petLine(j)}\n${owner(j)}`, brief(j), "Condition: _______________\n\nGroomer: ________________\n\nStart: ______  Finish: ______\n\nNotes: __________________"]),
          footer: "Write your name or initials when you take a dog. Front desk checked: ______________________" }],
      })
    : downloadSheetPdf({
        title: "Grooming", subtitle: dayLabel, fileName: `grooming-stations-${pdfDay(day)}.pdf`,
        total: { value: petTotal, label: "dogs", sub: `${jobs.length} appts` },
        sections: byStation.map(([station, list]) => ({ heading: `Grooming · ${station}`, counts: `${list.reduce((s, j) => s + j.pets.length, 0)} dogs · ${list.length} appointments`,
          columns: [{ label: "Time", width: 18 }, { label: "Dog & breed", width: 45 }, { label: "Owner", width: 32 }, { label: "Service / brief" }, { label: "Groomer", width: 24 }, { label: "Start / Done / Out", width: 30 }],
          rows: list.map((j) => [time(j), petLine(j), owner(j), brief(j), "", "[ ]   [ ]   [ ]"]) })),
      });

  const toggle = (
    <div className="mb-3 flex flex-wrap items-start gap-2 print:hidden">
      <PdfButton onClick={pdf} />
      <GroomingJobCardsButton
        tenantId={tenantId}
        jobs={familyOrder}
        day={day}
        waitingNumbers={nums}
        alerts={alerts}
      />
      {(["master", "station"] as Layout[]).map((l) => (
        <Button
          key={l}
          type="button"
          onClick={() => setLayout(l)}
          className={`rounded-lg border px-3 py-1.5 text-sm font-semibold ${
            layout === l
              ? "border-primary bg-primary text-primary-foreground"
              : "border-border bg-card text-foreground hover:bg-muted"
          }`}
        >
          {l === "master" ? "Master parlour sheet" : "One page per station"}
        </Button>
      ))}
    </div>
  );

  const dogCell = (j: (typeof jobs)[number]) => (
    <td className={TD}>
      {j.pets.map((p) => (
        <div key={p.id} className="font-bold">
          <span className="mr-1.5 inline-grid h-7 min-w-7 place-items-center rounded-md border-2 border-foreground px-1 text-base font-black tabular-nums print:text-[11pt]">
            {nums.get(`${j.id}:${p.id}`) ?? "?"}
          </span>
          {p.name}
          <AlertChips alerts={alerts[p.id]?.alerts ?? []} />
          {p.breed && <span className="ml-1 text-xs font-normal print:text-[8pt]">({p.breed})</span>}
        </div>
      ))}
      <div className="text-xs print:text-[8pt]">
        {j.customer_name}
        {showPhone && j.customer_mobile ? ` · ${j.customer_mobile}` : ""}
      </div>
      {(familySizes.get(j.id) ?? 0) > 1 && (
        <div className="mt-1 flex items-center gap-1 text-xs font-semibold text-muted-foreground print:text-[8pt]">
          <Link2 className="h-3 w-3" aria-hidden="true" /> Family · {familySizes.get(j.id)} dogs
        </div>
      )}
    </td>
  );

  const briefCell = (j: (typeof jobs)[number]) => (
    <td className={TD}>
      <div className="font-semibold">{j.package_name ?? "—"}</div>
      {(briefs[j.id] ?? []).map((line, i) => (
        <div key={i} className="text-xs print:text-[8pt]">{line}</div>
      ))}
      {j.notes && <div className="text-xs print:text-[8pt]">{j.notes}</div>}
      {j.pets
        .map((p) => alerts[p.id]?.medical)
        .filter(Boolean)
        .map((m, i) => (
          <div key={i} className="text-xs font-semibold print:text-[8pt]">Medical: {m}</div>
        ))}
    </td>
  );

  const writeBox = <div className="h-7 border-b border-dashed border-foreground/40" />;
  const recordLine = (label: string) => (
    <div className="flex min-w-0 items-end gap-1">
      <span className="shrink-0 text-[10px] font-semibold print:text-[8pt]">{label}</span>
      <span className="h-4 min-w-0 flex-1 border-b border-dotted border-foreground/60" />
    </div>
  );

  if (layout === "master") {
    return (
      <>
        {toggle}
        <div className="mx-auto max-w-[210mm] [&_header]:print:!flex [&_header_h2]:print:text-[16pt] [&_header_p]:print:text-[10pt]">
        <Sheet
          title="Master parlour sheet"
          subtitle={dayLabel}
          meta={
            <div>
              <span className="text-lg font-black">{petTotal} dogs</span> · {jobs.length} appointments · {byStation.length} station{byStation.length === 1 ? "" : "s"}
            </div>
          }
        >
          <p className="mb-3 text-xs font-medium text-muted-foreground print:hidden">A4 portrait · Waiting-number order · Complete the parlour record as each dog is groomed.</p>
          <table className={`${TABLE} [&_td]:break-words [&_td]:print:px-1 [&_th]:print:px-1`}>
            <thead>
              <tr>
                <th className={TH} style={{ width: "12%" }}>Time / station</th>
                <th className={TH} style={{ width: "27%" }}>Dog / owner</th>
                <th className={TH} style={{ width: "32%" }}>Service / brief</th>
                <th className={TH} style={{ width: "29%" }}>Parlour record</th>
              </tr>
            </thead>
            <tbody>
              {familyOrder.map((j) => (
                <tr key={j.id} className="break-inside-avoid">
                  <td className={TD}>
                    <div className="font-bold">{fmtTime(j.start_at)}</div>
                    <div className="text-xs print:text-[8pt]">{j.duration_minutes ? `${j.duration_minutes} min` : ""}</div>
                    <div className="mt-2 text-xs font-semibold print:text-[8pt]">{j.groomer}</div>
                  </td>
                  {dogCell(j)}
                  {briefCell(j)}
                  <td className={TD}>
                    <div className="space-y-2 print:space-y-1.5">
                      {recordLine("Condition:")}
                      {recordLine("Groomer:")}
                      <div className="grid grid-cols-2 gap-2">
                        {recordLine("Start:")}
                        {recordLine("Finish:")}
                      </div>
                      {recordLine("Notes:")}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-3 text-[11px] font-semibold uppercase tracking-wide print:text-[8pt]">
            Write your name or initials when you take a dog. Front desk checked: ______________________
          </p>
        </Sheet>
        </div>
      </>
    );
  }

  return (
    <>
      {toggle}
      {byStation.map(([station, list]) => (
        <Sheet
          key={station}
          title={`Grooming · ${station}`}
          subtitle={dayLabel}
          meta={<div><span className="text-lg font-black">{list.reduce((s, j) => s + j.pets.length, 0)} dogs</span> · {list.length} appointments</div>}
        >
          <table className={TABLE}>
            <thead>
              <tr>
                <th className={TH} style={{ width: "10%" }}>Time</th>
                <th className={TH} style={{ width: "22%" }}>Dog / owner</th>
                <th className={TH}>Service / brief</th>
                <th className={TH} style={{ width: "14%" }}>Groomer</th>
                <th className={TH} style={{ width: "18%" }}>Start · Done · Out</th>
              </tr>
            </thead>
            <tbody>
              {list.map((j) => (
                <tr key={j.id} className="break-inside-avoid">
                  <td className={TD}>
                    <div className="font-bold">{fmtTime(j.start_at)}</div>
                    <div className="text-xs print:text-[8pt]">{j.duration_minutes ? `${j.duration_minutes} min` : ""}</div>
                  </td>
                  {dogCell(j)}
                  {briefCell(j)}
                  <td className={TD}>{writeBox}</td>
                  <td className={TD}>
                    <div className="flex flex-wrap gap-2">
                      <Tick label="Start" />
                      <Tick label="Done" />
                      <Tick label="Out" />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Sheet>
      ))}
    </>
  );
}
