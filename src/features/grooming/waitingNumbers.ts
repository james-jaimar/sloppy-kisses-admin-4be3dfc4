import { supabase } from "@/lib/supabase/client";

/** Read/allocate once in the database; never derive a physical number from display order. */
export async function fetchGroomingWaitingNumbers(tenantId: string, day: Date): Promise<Map<string, number>> {
  const serviceDay = `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, "0")}-${String(day.getDate()).padStart(2, "0")}`;
  const { data, error } = await supabase.rpc("grooming_numbers_for_day", {
    p_tenant: tenantId, p_day: serviceDay,
  });
  if (error) throw error;
  return new Map((data ?? []).map((row) => [row.booking_id, row.waiting_number]));
}