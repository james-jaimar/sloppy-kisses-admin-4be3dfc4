import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase/client";
import { useCurrentUser } from "@/lib/tenant/TenantContext";
import {
  johannesburgToday,
  summarizeDaycarePayments,
  type DaycareInvoice,
  type DaycarePaymentStatus,
} from "./paymentStatus";

const EMPTY: Record<string, DaycarePaymentStatus> = {};

function simpleStatuses(ids: string[], status: DaycarePaymentStatus["status"]) {
  return Object.fromEntries(ids.map((id) => [id, {
    status, invoiceId: null, invoiceNumber: null, balanceDue: 0,
    dueDate: null, periodStart: null, invoiceCount: 0,
  }])) as Record<string, DaycarePaymentStatus>;
}

async function fetchDaycareInvoices(tenantId: string, customerIds: string[]): Promise<DaycareInvoice[]> {
  const rows: DaycareInvoice[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await supabase
      .from("invoices")
      .select("id, invoice_number, customer_id, status, balance_due, total, due_date, billing_period_start")
      .eq("tenant_id", tenantId)
      .in("customer_id", customerIds)
      .is("booking_id", null)
      .not("billing_period_start", "is", null)
      .ilike("notes", "%daycare%")
      .order("billing_period_start", { ascending: false })
      .order("id", { ascending: true })
      .range(from, from + 999);
    if (error) throw error;
    const invoiceRows = (data ?? []) as unknown as DaycareInvoice[];
    rows.push(...invoiceRows.map((inv) => ({
      ...inv,
      balance_due: Number(inv.balance_due),
      total: Number(inv.total),
    })));
    if (!data || data.length < 1000) break;
  }
  return rows;
}

/** One batched, permission-checked read for every family on a daycare screen. */
export function useDaycarePaymentStatuses(
  tenantId: string | null | undefined,
  customerIds: string[],
): Record<string, DaycarePaymentStatus> {
  const { hasPermission, profile } = useCurrentUser();
  const canView = profile?.user_type === "platform" || hasPermission("invoices.view");
  const ids = [...new Set(customerIds)].sort();
  const today = johannesburgToday();
  const q = useQuery({
    queryKey: ["daycare-payment-statuses", tenantId, ids, today],
    enabled: Boolean(tenantId && ids.length && canView),
    queryFn: () => fetchDaycareInvoices(tenantId as string, ids),
    staleTime: 15_000,
    refetchInterval: 30_000,
  });

  return useMemo(() => {
    if (!ids.length) return EMPTY;
    if (!canView || q.isError) return simpleStatuses(ids, "unavailable");
    if (q.isLoading) return simpleStatuses(ids, "loading");
    return summarizeDaycarePayments(q.data ?? [], ids, today);
    // The sorted ID list is stable by value for this screen's query.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ids.join(","), tenantId, canView, today, q.data, q.isError, q.isLoading]);
}
