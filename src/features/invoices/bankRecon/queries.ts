import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase/client";
import { paymentRefreshKeys } from "@/features/shared/payments/invoiceSummary";
import { createMatcher, type MatchData } from "./matcher";
import type { StatementTxn } from "./statementParser";
import { sessionLines } from "./session";
import type { SettledPortion, SplitAllocation } from "./splitAllocation";

const db = supabase as any;

export interface BankLine {
  id: string; txn_date: string; description: string; amount: number; status: string; match_reason: string | null;
  line_hash: string; statement_name: string | null; invoice_id: string | null; customer_id: string | null; payment_id: string | null;
  source?: "fnb" | "yoco"; source_receipt?: string | null; transaction_time?: string | null;
  invoice: { id: string; invoice_number: string | null; balance_due: number; customer: { full_name: string | null } | null } | null;
  customer: { full_name: string | null; customer_number: string | null } | null;
  payment: { id: string; payment_allocations: { amount: number; invoice: { invoice_number: string | null } | null }[] } | null;
}

async function fetchAll(build: (from: number, to: number) => any) {
  const out: any[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await build(from, from + 999);
    if (error) throw error;
    out.push(...(data ?? []));
    if (!data || data.length < 1000) return out;
  }
}

export function useBankLines(tenantId: string | null, hashes: string[] | null) {
  return useQuery({
    queryKey: ["bank-lines", tenantId, hashes],
    enabled: Boolean(tenantId && hashes?.length),
    queryFn: async (): Promise<BankLine[]> => {
      if (!hashes?.length) return [];
      const rows: BankLine[] = [];
      const unique = [...new Set(hashes)];
      for (let i = 0; i < unique.length; i += 200) {
        rows.push(...await fetchAll((a, b) => db.from("bank_statement_lines")
      .select("*, invoice:invoices(id, invoice_number, balance_due, customer:customers(full_name)), customer:customers(full_name, customer_number), payment:payments(id, payment_allocations(amount, invoice:invoices(invoice_number)))")
      .eq("tenant_id", tenantId).in("line_hash", unique.slice(i, i + 200)).order("txn_date").order("created_at").range(a, b)));
      }
      return rows;
    },
  });
}

async function loadMatchData(tenantId: string, fromDate: string): Promise<MatchData> {
  const since = new Date(new Date(fromDate).getTime() - 15 * 86400000).toISOString();
  const [invoices, estimates, customers, pets, payments] = await Promise.all([
    fetchAll((a, b) => db.from("invoices").select("id, invoice_number, xero_invoice_number, customer_id, booking_id, total, balance_due, status").eq("tenant_id", tenantId).not("status", "in", "(cancelled)").order("id").range(a, b)),
    fetchAll((a, b) => db.from("estimates").select("estimate_number, booking_id, customer_id").eq("tenant_id", tenantId).range(a, b)),
    fetchAll((a, b) => db.from("customers").select("id, first_name, last_name, customer_number").eq("tenant_id", tenantId).range(a, b)),
    fetchAll((a, b) => db.from("pets").select("customer_id, name").eq("tenant_id", tenantId).range(a, b)),
    fetchAll((a, b) => db.from("payments").select("invoice_id, customer_id, amount, paid_at, payment_method").eq("tenant_id", tenantId).not("status", "in", "(failed,cancelled,voided,refunded)").gte("paid_at", since).order("id").range(a, b)),
  ]);
  return { invoices, estimates, customers, pets, payments };
}

async function chunked<T>(items: T[], size: number, fn: (t: T) => Promise<void>) {
  for (let i = 0; i < items.length; i += size) await Promise.all(items.slice(i, i + size).map(fn));
}

/** Use a fresh matcher for this session, preserving recorded/ignored lines and other uploads. */
export async function rematchLines(tenantId: string, hashes: string[] | null = null) {
  if (!hashes?.length) return;
  const candidates = await fetchAll((a, b) => db.from("bank_statement_lines").select("id, line_hash, txn_date, description, amount, status, invoice_id, customer_id, match_reason, source")
    .eq("tenant_id", tenantId).not("status", "in", "(reconciled,ignored)").order("txn_date").order("created_at").range(a, b));
  const open = sessionLines(candidates, hashes);
  if (!open?.length) return;
  const matchData = await loadMatchData(tenantId, open[0].txn_date);
  // Drafts are visible as Yoco review evidence, never eligible for FNB automatic matching.
  const match = open.some((l) => l.source === "yoco") ? createMatcher(matchData) : null;
  const bankMatch = createMatcher({ ...matchData, invoices: matchData.invoices.filter((i) => i.status !== "draft") });
  const changes = open.map((l: any) => ({ l, r: (l.source === "yoco" ? match : bankMatch)({ ...l, amount: Number(l.amount) }) }))
    .filter(({ l, r }: any) => l.status !== r.status || l.invoice_id !== r.invoice_id || l.customer_id !== r.customer_id || l.match_reason !== r.reason);
  await chunked(changes, 20, async ({ l, r }: any) => {
    const { error: e } = await db.from("bank_statement_lines").update({ status: r.status, match_reason: r.reason, invoice_id: r.invoice_id, customer_id: r.customer_id }).eq("id", l.id);
    if (e) throw e;
  });
}

export function useImportStatement(tenantId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ name, txns }: { name: string; txns: StatementTxn[] }) => {
      const rows = txns.map((t) => ({ ...t, tenant_id: tenantId, statement_name: name }));
      for (let i = 0; i < rows.length; i += 200) {
        const { error } = await db.from("bank_statement_lines").upsert(rows.slice(i, i + 200), { onConflict: "tenant_id,line_hash", ignoreDuplicates: true });
        if (error) throw error;
      }
      const hashes = txns.map((t) => t.line_hash);
      await rematchLines(tenantId, hashes);
      return hashes;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["bank-lines", tenantId] }),
  });
}

export function useRematch(tenantId: string) {
  const qc = useQueryClient();
  return useMutation({ mutationFn: (hashes: string[] | null) => rematchLines(tenantId, hashes), onSuccess: () => qc.invalidateQueries({ queryKey: ["bank-lines", tenantId] }) });
}

export function useSetLine(tenantId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, patch }: { id: string; patch: Record<string, unknown> }) => {
      const { error } = await db.from("bank_statement_lines").update(patch).eq("id", id).eq("tenant_id", tenantId);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["bank-lines", tenantId] }),
  });
}

export async function findInvoiceByNumber(tenantId: string, text: string) {
  const d = text.replace(/\D/g, "");
  if (!d) return null;
  const { data } = await db.from("invoices").select("id, customer_id, invoice_number, balance_due, status")
    .eq("tenant_id", tenantId).or(`invoice_number.ilike.%${d},xero_invoice_number.ilike.%${d}`).not("status", "in", "(draft,cancelled)").limit(2);
  return data?.length === 1 ? data[0] : null;
}

/** Atomically record each line, rechecking balances/permissions and preserving its source method. */
export function useRecordMatched(tenantId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (lines: BankLine[]) => {
      let done = 0;
      for (const l of lines) {
        if (!l.invoice_id || !l.customer_id || l.status !== "matched") continue;
        const { error } = await supabase.rpc("record_bank_statement_payment" as any, {
          p_line_id: l.id, p_customer_id: l.customer_id,
          p_allocations: [{ invoice_id: l.invoice_id, amount: Number(l.amount) }], p_settled: [],
        });
        if (error) throw error;
        done++;
      }
      return done;
    },
    onSettled: () => {
      qc.invalidateQueries({ queryKey: ["bank-lines", tenantId] });
      for (const k of paymentRefreshKeys(tenantId, "")) qc.invalidateQueries({ queryKey: k });
    },
  });
}

/** Records one shared bank payment and its invoice allocations atomically. */
export function useRecordBankSplit(tenantId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ lineId, customerId, allocations, settled = [] }: { lineId: string; customerId: string; allocations: SplitAllocation[]; settled?: SettledPortion[] }) => {
      const { data, error } = await supabase.rpc("record_bank_statement_payment" as any, {
        p_line_id: lineId,
        p_customer_id: customerId,
        p_allocations: allocations,
        p_settled: settled,
      });
      if (error) throw error;
      return data;
    },
    onSuccess: (_result, input) => {
      qc.invalidateQueries({ queryKey: ["bank-lines", tenantId] });
      for (const key of paymentRefreshKeys(tenantId, "", input.allocations)) qc.invalidateQueries({ queryKey: key });
    },
  });
}

/** Recently paid invoices, offered as "already settled" portions of a bank payment. */
export function useCustomerPaidInvoices(tenantId: string, customerId: string | null) {
  return useQuery({
    queryKey: ["customer-paid-invoices", tenantId, customerId],
    enabled: Boolean(customerId),
    queryFn: async () => {
      const { data, error } = await db
        .from("invoices")
        .select("id, invoice_number, total, balance_due, issue_date")
        .eq("tenant_id", tenantId)
        .eq("customer_id", customerId)
        .eq("status", "paid")
        .order("issue_date", { ascending: false, nullsFirst: false })
        .limit(24);
      if (error) throw error;
      return (data ?? []) as { id: string; invoice_number: string | null; total: number; balance_due: number; issue_date: string | null }[];
    },
  });
}
