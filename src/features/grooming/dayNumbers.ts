export interface GroomDayJob {
  id: string;
  customer_id?: string | null;
  waiting_number?: number | null;
  start_at: string | null;
  station: string;
  pets: { id: string }[];
}

/** Families follow their earliest slot; their appointments stay together across stations. */
export function groupGroomDayJobs<T extends GroomDayJob>(jobs: T[]): T[][] {
  const sorted = [...jobs].sort(
    (a, b) =>
      (a.start_at ?? "").localeCompare(b.start_at ?? "") ||
      a.station.localeCompare(b.station, undefined, { numeric: true }) ||
      a.id.localeCompare(b.id),
  );
  const groups = new Map<string, T[]>();
  for (const job of sorted) {
    const key = job.customer_id ? `customer:${job.customer_id}` : `booking:${job.id}`;
    const group = groups.get(key);
    if (group) group.push(job);
    else groups.set(key, [job]);
  }
  return [...groups.values()];
}

/** All dogs display their family's persisted daily waiting-area number. */
export function groomDayNumbers(jobs: GroomDayJob[]): Map<string, number> {
  const out = new Map<string, number>();
  for (const j of jobs) {
    if (j.waiting_number == null) continue;
    for (const p of j.pets) out.set(`${j.id}:${p.id}`, j.waiting_number);
  }
  return out;
}
