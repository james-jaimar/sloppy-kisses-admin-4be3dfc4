import { describe, expect, it } from "vitest";
import { normaliseYocoReferences, parseYocoCsv } from "./yocoParser";

const header = "Receipt,Date,Time,Status,Total (incl. tax),Currency,Note,Items";
const row = (receipt = "2026/12/037040", status = "Approved", amount = "445", note = "SKO1870") => `${receipt},2026/12/12,13:08:12,${status},${amount},ZAR,${note},Custom Amount`;
const parse = (...rows: string[]) => parseYocoCsv(`\uFEFFsep=,\r\n${header}\r\n${rows.join("\r\n")}\r\n`);

describe("Yoco Transactions CSV", () => {
  it("reads the gross amount, original receipt and local transaction time", () => {
    expect(parse(row()).txns).toEqual([{ txn_date: "2026-12-12", transaction_time: "13:08:12", source: "yoco", source_receipt: "2026/12/037040", line_hash: "yoco|2026/12/037040", amount: 445, balance: null, description: "Yoco receipt 2026/12/037040 · SK01870 · Custom Amount" }]);
  });
  it("excludes aborted, refunded/non-positive entries and duplicate receipts", () => {
    const result = parse(row(), row(), row("abort", "Aborted"), row("refund", "Approved", "-445"), row("zero", "Approved", "0"));
    expect(result.txns).toHaveLength(1);
    expect(result.skipped).toBe(4);
  });
  it("uses stable receipt identities across overlapping/reordered reports", () => {
    const first = parse(row(), row("second"));
    const next = parse(row("second"), row());
    expect(first.txns.map((t) => t.line_hash).sort()).toEqual(next.txns.map((t) => t.line_hash).sort());
  });
  it("handles quoted commas and SK references in items", () => {
    expect(parse(row("receipt", "Approved", '"1,234.50"', '"sk00663, note"')).txns[0]).toMatchObject({ amount: 1234.5, description: expect.stringContaining("SK00663, note") });
    expect(normaliseYocoReferences("1 x Custom amount (SK000663), SK03873tip")).toBe("1 x Custom amount (SK00663), SK03873tip");
  });
  it("rejects conflicting duplicate receipts, malformed dates and other currencies", () => {
    expect(() => parse(row(), row(undefined, "Approved", "500"))).toThrow("conflicting details");
    expect(() => parse(row().replace("2026/12/12", "2026/02/31"))).toThrow("Invalid receipt, date or time");
    expect(() => parse(row().replace(",ZAR,", ",USD,"))).toThrow("Only ZAR");
    expect(() => parse(row(undefined, "Approved", "invalid"))).toThrow("Invalid amount");
    expect(() => parseYocoCsv("Name,Amount\nSomeone,400")).toThrow("Yoco Transactions");
  });
});