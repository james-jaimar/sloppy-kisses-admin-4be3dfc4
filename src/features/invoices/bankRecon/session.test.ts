import { describe, expect, it } from "vitest";
import { sessionLines } from "./session";

describe("bank reconciliation session", () => {
  const lines = [{ line_hash: "october", status: "matched" }, { line_hash: "november", status: "matched" }];
  it("clears only the view, retaining saved rows", () => {
    expect(sessionLines(lines, [])).toEqual([]);
    expect(lines).toHaveLength(2);
    expect(sessionLines(lines, null)).toEqual(lines);
  });
  it("selects only fresh statement rows, including deduplicated re-uploads", () => {
    expect(sessionLines(lines, ["november", "november"])).toEqual([lines[1]]);
  });
});