import Papa from "papaparse";
import type { StatementTxn } from "./statementParser";

/** Canonicalise only explicit SK references; retain all other terminal text. */
export function normaliseYocoReferences(text: string): string {
  return text.replace(/\bsk[\s#:\-]*([\dO]{2,8})(?!\d)/gi, (original, value: string) => {
    const digits = value.replace(/o/gi, "0").replace(/^0+/, "");
    return digits.length <= 5 ? `SK${digits.padStart(5, "0")}` : original;
  });
}

export function parseYocoCsv(text: string): { txns: StatementTxn[]; skipped: number } {
  const cleaned = text.replace(/^\uFEFF/, "").replace(/^sep=,\s*\r?\n/i, "");
  const result = Papa.parse<Record<string, string>>(cleaned, { header: true, skipEmptyLines: "greedy", transformHeader: (h) => h.trim() });
  const required = ["Receipt", "Date", "Time", "Status", "Total (incl. tax)", "Currency", "Note", "Items"];
  if (required.some((h) => !result.meta.fields?.includes(h))) throw new Error("Please upload a Yoco Transactions CSV export.");
  if (result.errors.length) throw new Error("The Yoco CSV has incomplete or invalid rows. Please export it again.");
  const receipts = new Map<string, string>();
  const txns: StatementTxn[] = [];
  let skipped = 0;
  for (const [index, row] of result.data.entries()) {
    if (row.Status.trim().toLowerCase() !== "approved") { skipped++; continue; }
    const amount = Number(row["Total (incl. tax)"].replace(/,/g, "").trim());
    if (!Number.isFinite(amount)) throw new Error(`Invalid amount on Yoco row ${index + 2}.`);
    if (amount <= 0) { skipped++; continue; }
    const receipt = row.Receipt.trim();
    const date = row.Date.trim().replace(/\//g, "-");
    const time = row.Time.trim();
    if (!receipt || !/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^([01]\d|2[0-3]):[0-5]\d:[0-5]\d$/.test(time)
      || !Number.isFinite(Date.parse(`${date}T${time}Z`)) || new Date(`${date}T${time}Z`).toISOString().slice(0, 10) !== date) {
      throw new Error(`Invalid receipt, date or time on Yoco row ${index + 2}.`);
    }
    if (row.Currency.trim().toUpperCase() !== "ZAR") throw new Error("Only ZAR Yoco transactions can be reconciled here.");
    const description = normaliseYocoReferences([`Yoco receipt ${receipt}`, row.Note.trim(), row.Items.trim()].filter(Boolean).join(" · "));
    const fingerprint = `${date}|${time}|${amount.toFixed(2)}|${description}`;
    if (receipts.has(receipt)) {
      if (receipts.get(receipt) !== fingerprint) throw new Error(`Yoco receipt ${receipt} appears with conflicting details.`);
      skipped++; continue;
    }
    receipts.set(receipt, fingerprint);
    txns.push({ txn_date: date, transaction_time: time, description, amount, balance: null, source: "yoco", source_receipt: receipt, line_hash: `yoco|${receipt}` });
  }
  return { txns, skipped };
}