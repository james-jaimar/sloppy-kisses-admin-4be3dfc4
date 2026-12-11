import { beforeEach, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ from: vi.fn(), matcher: vi.fn(), makeMatcher: vi.fn(), update: vi.fn() }));
vi.mock("@/lib/supabase/client", () => ({ supabase: { from: mocks.from } }));
vi.mock("./matcher", () => ({ createMatcher: mocks.makeMatcher }));
import { rematchLines } from "./queries";

beforeEach(() => {
  vi.clearAllMocks();
  mocks.matcher.mockReturnValue({ status: "matched", invoice_id: "invoice", customer_id: "customer", reason: "Exact" });
  mocks.makeMatcher.mockReturnValue(mocks.matcher);
  mocks.from.mockImplementation((table: string) => {
    const rows = table === "bank_statement_lines" ? [
      { id: "oct", line_hash: "oct", txn_date: "2026-10-01", amount: 100, status: "needs_manual" },
      { id: "nov", line_hash: "nov", txn_date: "2026-11-01", amount: 100, status: "needs_manual" },
    ] : [];
    const chain: any = {};
    for (const method of ["select", "eq", "not", "order", "gte"]) chain[method] = vi.fn(() => chain);
    chain.update = mocks.update.mockImplementation(() => chain);
    chain.range = vi.fn(async () => ({ data: rows, error: null }));
    chain.then = (resolve: any) => Promise.resolve({ error: null }).then(resolve);
    return chain;
  });
});

it("starts a fresh matcher for November and never matches or changes October rows", async () => {
  await rematchLines("tenant", ["nov"]);
  expect(mocks.makeMatcher).toHaveBeenCalledOnce();
  expect(mocks.matcher).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ id: "nov" }));
  expect(mocks.update).toHaveBeenCalledOnce();
  await rematchLines("tenant", ["nov"]);
  expect(mocks.makeMatcher).toHaveBeenCalledTimes(2);
});

it("a cleared session does not read or mutate saved rows", async () => {
  await rematchLines("tenant", []);
  expect(mocks.from).not.toHaveBeenCalled();
  expect(mocks.makeMatcher).not.toHaveBeenCalled();
});