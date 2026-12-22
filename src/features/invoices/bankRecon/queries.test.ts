import { beforeEach, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ from: vi.fn(), matcher: vi.fn(), makeMatcher: vi.fn(), update: vi.fn(), rpc: vi.fn(), invalidate: vi.fn() }));
vi.mock("@/lib/supabase/client", () => ({ supabase: { from: mocks.from, rpc: mocks.rpc } }));
vi.mock("@tanstack/react-query", () => ({ useMutation: (options: any) => options, useQuery: (options: any) => options, useQueryClient: () => ({ invalidateQueries: mocks.invalidate }) }));
vi.mock("./matcher", () => ({ createMatcher: mocks.makeMatcher }));
import { rematchLines, useBankLines, useRecordMatched } from "./queries";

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

it("records matched Yoco lines through the atomic operation, never a direct payment insert", async () => {
  mocks.rpc.mockResolvedValue({ data: { payment_id: "payment" }, error: null });
  const mutation: any = useRecordMatched("tenant");
  const result = await mutation.mutationFn([
    { id: "yoco-line", source: "yoco", status: "matched", invoice_id: "invoice", customer_id: "customer", amount: 445 },
    { id: "paid", status: "already_recorded", invoice_id: "invoice", customer_id: "customer", amount: 445 },
  ]);
  expect(result).toBe(1);
  expect(mocks.rpc).toHaveBeenCalledExactlyOnceWith("record_bank_statement_payment", { p_line_id: "yoco-line", p_customer_id: "customer", p_allocations: [{ invoice_id: "invoice", amount: 445 }], p_settled: [] });
  expect(mocks.from).not.toHaveBeenCalled();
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
it("no upload never loads or rechecks saved statements", async () => {
  const query: any = useBankLines("tenant", null);
  expect(query.enabled).toBe(false);
  expect(await query.queryFn()).toEqual([]);
  await rematchLines("tenant", null);
  expect(mocks.from).not.toHaveBeenCalled();
});

it("loads only the current upload hashes", async () => {
  const inFilter = vi.fn();
  const chain: any = {};
  for (const method of ["select", "eq", "order"]) chain[method] = vi.fn(() => chain);
  chain.in = inFilter.mockReturnValue(chain);
  chain.range = vi.fn().mockResolvedValue({ data: [], error: null });
  mocks.from.mockReturnValue(chain);
  const query: any = useBankLines("tenant", ["nov", "nov"]);
  expect(query.enabled).toBe(true);
  expect(query.queryKey).toEqual(["bank-lines", "tenant", ["nov", "nov"]]);
  await query.queryFn();
  expect(inFilter).toHaveBeenCalledExactlyOnceWith("line_hash", ["nov"]);
});
