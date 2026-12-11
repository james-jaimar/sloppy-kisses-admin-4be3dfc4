/** Pure FNB statement text parsing: turns extracted statement lines into credit transactions. */
export interface StatementTxn {
  txn_date: string; // yyyy-MM-dd
  description: string;
  amount: number;
  balance: number | null;
  line_hash: string;
}

const MONTHS: Record<string, number> = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12 };
const LINE = /^(\d{1,2}) ([A-Za-z]{3}) (.+?) ([\d,]+\.\d{2}) ?(Cr)? ([\d,]+\.\d{2}) ?(Cr|Dr)?(?: [\d,]+\.\d{2})?$/;
const num = (s: string) => Number(s.replace(/,/g, ""));

/** Statement closing date, e.g. "2026/11/30", used to give each line its year. */
export function statementDate(text: string): { year: number; month: number } | null {
  const w = text.match(/Statement Date\s*:\s*\d{1,2} ([A-Za-z]{3})[a-z]* (20\d{2})/i);
  if (w && MONTHS[w[1].toLowerCase()]) return { year: Number(w[2]), month: MONTHS[w[1].toLowerCase()] };
  const m = text.match(/\b(20\d{2})\/(\d{2})\/(\d{2})\b/);
  return m ? { year: Number(m[1]), month: Number(m[2]) } : null;
}

export function parseStatementLines(lines: string[], fallbackYear = new Date().getFullYear()): StatementTxn[] {
  const stmt = statementDate(lines.join("\n"));
  const out: StatementTxn[] = [];
  const seen = new Map<string, number>();
  for (const raw of lines) {
    const line = raw.replace(/\s+/g, " ").trim();
    const m = line.match(LINE);
    if (!m || !m[5]) continue; // credits only
    const month = MONTHS[m[2].toLowerCase()];
    if (!month) continue;
    const year = stmt ? (month > stmt.month ? stmt.year - 1 : stmt.year) : fallbackYear;
    const txn_date = `${year}-${String(month).padStart(2, "0")}-${m[1].padStart(2, "0")}`;
    const amount = num(m[4]);
    const balance = num(m[6]);
    const base = `${txn_date}|${m[3]}|${amount.toFixed(2)}|${balance.toFixed(2)}`;
    const n = (seen.get(base) ?? 0) + 1;
    seen.set(base, n);
    out.push({ txn_date, description: m[3].trim(), amount, balance, line_hash: n > 1 ? `${base}|${n}` : base });
  }
  return out;
}
