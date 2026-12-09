export interface GroomDayJob {
  id: string;
  customer_id?: string | null;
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

/** One consecutive crate/tag number per dog appointment, using the shared family order. */
export function groomDayNumbers(jobs: GroomDayJob[]): Map<string, number> {
  const out = new Map<string, number>();
  let n = 1;
  for (const group of groupGroomDayJobs(jobs)) {
    for (const j of group) for (const p of j.pets) out.set(`${j.id}:${p.id}`, n++);
  }
  return out;
}
