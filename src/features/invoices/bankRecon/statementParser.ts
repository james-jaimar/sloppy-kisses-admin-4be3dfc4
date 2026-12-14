/** Pure FNB statement text parsing: turns extracted statement lines into credit transactions. */
export interface StatementTxn {
  txn_date: string; // yyyy-MM-dd
  description: string;
  amount: number;
  balance: number | null;
  line_hash: string;
  source?: "fnb" | "yoco";
  source_receipt?: string;
  transaction_time?: string;
}

const MONTHS: Record<string, number> = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12 };
const LINE = /^(\d{1,2}) ([A-Za-z]{3}) (.+?) ([\d,]+\.\d{2}) ?(Cr)? ([\d,]+\.\d{2}) ?(Cr|Dr)?(?: [\d,]+\.\d{2})?$/;
const num = (s: string) => Number(s.replace(/,/g, ""));
// History exports include a year, service fee and separate CR/DR columns.
const HISTORY_LINE = /^(\d{1,2}) ([A-Za-z]{3}) (20\d{2}) (.+?) (-?[\d,]+\.\d{2}) (-?[\d,]+\.\d{2}) (CR|DR) (-?[\d,]+\.\d{2}) (CR|DR)$/i;

function parseHistoryLines(lines: string[]): StatementTxn[] {
  const out: StatementTxn[] = [];
  const seen = new Map<string, number>();
  let pending: { date: string; description: string; amount: number; balance: number; credit: boolean } | null = null;
  let continuation = false;
  function flush() {
    if (!pending?.credit) return;
    const { date: txn_date, description, amount, balance } = pending;
    const base = `${txn_date}|${description}|${amount.toFixed(2)}|${balance.toFixed(2)}`;
    const n = (seen.get(base) ?? 0) + 1;
    seen.set(base, n);
    out.push({ txn_date, description, amount, balance, line_hash: n > 1 ? `${base}|${n}` : base });
  }
  for (const line of lines) {
    const m = line.match(HISTORY_LINE);
    if (m) {
      flush();
      pending = null;
      const month = MONTHS[m[2].toLowerCase()];
      if (!month) { continuation = false; continue; }
      const balance = num(m[8]);
      pending = {
        date: `${m[3]}-${String(month).padStart(2, "0")}-${m[1].padStart(2, "0")}`,
        description: m[4], amount: num(m[6]),
        balance: m[9].toUpperCase() === "DR" ? -Math.abs(balance) : Math.abs(balance),
        credit: m[7].toUpperCase() === "CR" && num(m[6]) > 0,
      };
      continuation = true;
    } else if (/^Date Description Service Fee Amount Balance$/i.test(line)) {
      continuation = true;
    } else if (/^(?:Printed\b|Transaction History\b|Nickname:|Selected Account:|Date:|Available Balance:|Current Balance:|info@|Address:|Tel:|Page\b)/i.test(line)) {
      continuation = false;
    } else if (/^\d{1,2} [A-Za-z]{3} 20\d{2}\b/.test(line)) {
      // Never attach an unparsed transaction to the preceding payment.
      flush(); pending = null; continuation = false;
    } else if (pending && continuation && line && line !== ".") {
      pending.description += ` ${line}`;
    }
  }
  flush();
  return out;
}

/** Statement closing date, e.g. "2026/11/30", used to give each line its year. */
export function statementDate(text: string): { year: number; month: number } | null {
  const w = text.match(/Statement Date\s*:\s*\d{1,2} ([A-Za-z]{3})[a-z]* (20\d{2})/i);
  if (w && MONTHS[w[1].toLowerCase()]) return { year: Number(w[2]), month: MONTHS[w[1].toLowerCase()] };
  const m = text.match(/\b(20\d{2})\/(\d{2})\/(\d{2})\b/);
  return m ? { year: Number(m[1]), month: Number(m[2]) } : null;
}

export function parseStatementLines(lines: string[], fallbackYear = new Date().getFullYear()): StatementTxn[] {
  const normalized = lines.map((line) => line.replace(/\s+/g, " ").trim());
  if (normalized.some((line) => HISTORY_LINE.test(line))) return parseHistoryLines(normalized);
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
