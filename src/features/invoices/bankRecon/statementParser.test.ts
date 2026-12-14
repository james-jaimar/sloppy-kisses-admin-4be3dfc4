import { describe, expect, it } from "vitest";
import { parseStatementLines } from "./statementParser";
import { extractRefs } from "./matcher";

describe("FNB Transaction History", () => {
  it("reads the payment amount, not service fee or debit balance, and keeps credits only", () => {
    const rows = parseStatementLines([
      "Transaction History", "Date: 13 Dec 2026",
      "14 Dec 2026 FNB APP PAYMENT FROM 0.00 10,040.00 CR 0.00 CR", "SK04323",
      "12 Dec 2026 Yoco M7X0H a94f41 5.00 9,017.73 CR -465,341.72 DR",
      "12 Dec 2026 #MONTHLY CREDIT FEE 0.00 -625.00 DR -471,984.90 DR",
      "LOAN REPAY",
    ]);
    expect(rows).toHaveLength(2);
    expect(rows[0]).toMatchObject({ txn_date: "2026-12-14", amount: 10040, balance: 0, description: "FNB APP PAYMENT FROM SK04323" });
    expect(rows[1]).toMatchObject({ amount: 9017.73, balance: -465341.72, description: "Yoco M7X0H a94f41" });
  });

  it("folds multiple wrapped references without attaching page furniture or the next debit", () => {
    const rows = parseStatementLines([
      "11 Dec 2026 FNB OB PMT INV- 0.00 1,000.00 CR -418,864.44 DR", "70573", "MOBILE",
      "Printed 2026-12-13, 17:15 © First National Bank", "info@fnb.co.za", "Address: P O Box 1153", "Tel: 0860",
      "Date Description Service Fee Amount Balance",
      "11 Dec 2026 QU-4849 23DEC-3JAN 0.00 5,562.50 CR -474,889.45 DR", "SQUIRE",
      "11 Dec 2026 FNB TRANSFER 0.00 -200.00 DR -475,089.45 DR", "DEBIT REFERENCE",
    ]);
    expect(rows.map((r) => r.description)).toEqual(["FNB OB PMT INV- 70573 MOBILE", "QU-4849 23DEC-3JAN SQUIRE"]);
    expect(extractRefs(rows[0].description).invoices).toEqual(["70573"]);
    expect(extractRefs(rows[1].description).quotes).toEqual(["4849"]);
  });

  it("uses explicit transaction years across year boundaries", () => {
    expect(parseStatementLines([
      "02 Jan 2027 PAYMENT 0.00 100.00 CR 200.00 CR",
      "31 Dec 2026 PAYMENT 0.00 100.00 CR 100.00 CR",
    ]).map((r) => r.txn_date)).toEqual(["2027-01-02", "2026-12-31"]);
  });

  it("keeps stable hashes on repeat and overlapping uploads and distinguishes identical occurrences", () => {
    const line = "11 Dec 2026 PAYMENT 0.00 100.00 CR -200.00 DR";
    const rows = parseStatementLines([line, line]);
    expect(parseStatementLines([line, line])).toEqual(rows);
    expect(parseStatementLines(["12 Dec 2026 OTHER 0.00 300.00 CR 100.00 CR", line])[1].line_hash).toBe(rows[0].line_hash);
    expect(rows[1].line_hash).toBe(`${rows[0].line_hash}|2`);
  });

  it("leaves existing monthly statement parsing and hashes unchanged", () => {
    const rows = parseStatementLines([
      "Statement Date: 02 January 2027",
      "31 Dec Magtape Credit Inv-70573 1,000.00Cr 2,000.00",
      "02 Jan Magtape Debit Bank 100.00 1,900.00 5.00",
    ]);
    expect(rows).toEqual([{ txn_date: "2026-12-31", description: "Magtape Credit Inv-70573", amount: 1000, balance: 2000, line_hash: "2026-12-31|Magtape Credit Inv-70573|1000.00|2000.00" }]);
  });
});