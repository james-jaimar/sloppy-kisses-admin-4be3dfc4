import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase/client";

export interface CustomerPickerRow {
  id: string;
  full_name: string | null;
  customer_number: string | null;
  email: string | null;
  mobile: string | null;
}

export const CUSTOMER_PICKER_LIMIT = 25;
export const CUSTOMER_PICKER_FIELDS = "id, full_name, customer_number, email, mobile";

export function customerPickerFilters(search: string): string[] {
  return search.trim().split(/\s+/)
    .map(token => token.replace(/[,()"']/g, "").trim())
    .filter(Boolean)
    .map(token => ["full_name", "first_name", "last_name", "email", "mobile", "customer_number"]
      .map(field => `${field}.ilike.%${token}%`).join(","));
}

export function useCustomerPickerSearch(tenantId: string | null | undefined, search: string, enabled: boolean) {
  return useQuery({
    queryKey: ["customers", "picker", tenantId, search.trim()],
    enabled: Boolean(tenantId) && enabled,
    staleTime: 60_000,
    queryFn: async ({ signal }) => {
      if (!tenantId) return { rows: [], hasMore: false };
      let query = supabase.from("customers")
        .select(CUSTOMER_PICKER_FIELDS)
        .eq("tenant_id", tenantId)
        .order("full_name", { ascending: true, nullsFirst: false })
        .order("id", { ascending: true })
        .limit(CUSTOMER_PICKER_LIMIT + 1)
        .abortSignal(signal);
      for (const filter of customerPickerFilters(search)) query = query.or(filter);
      const { data, error } = await query;
      if (error) throw error;
      return {
        rows: (data ?? []).slice(0, CUSTOMER_PICKER_LIMIT) as CustomerPickerRow[],
        hasMore: (data?.length ?? 0) > CUSTOMER_PICKER_LIMIT,
      };
    },
  });
}