import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Gift, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Checkbox } from "@/components/ui/checkbox";
import { supabase } from "@/lib/supabase/client";
import type { HotelGroomRequest } from "./queries";

export function HotelDaycareGroomPerk({ request }: { request: HotelGroomRequest }) {
  const qc = useQueryClient();
  const [saving, setSaving] = useState(false);
  const day = request.daycare_free_groom_day ?? request.window_end ?? "";
  const q = useQuery({
    queryKey: ["hotel_daycare_perk", request.id, day],
    enabled: Boolean(request.pet_id && day && request.package_id),
    queryFn: async () => {
      const { data, error } = await supabase.rpc("preview_hotel_daycare_free_groom", { p_request_id: request.id, p_day: day });
      if (error) throw error;
      return data === true;
    },
  });
  if (!request.pet_id || !request.package_id || !["pending", "scheduled"].includes(request.status)) return null;
  const locked = Boolean(request.billed_invoice_id || request.grooming_booking_id);
  async function save(use: boolean, date: string) {
    if (!date || saving) return;
    setSaving(true);
    const { error } = await supabase.from("hotel_grooming_requests").update({
      use_daycare_free_groom: use,
      daycare_free_groom_day: date,
      daycare_free_groom_applied: use,
    }).eq("id", request.id).eq("tenant_id", request.tenant_id);
    setSaving(false);
    if (error) return toast.error(error.message);
    await Promise.all(["hotel_groom_requests", "hotel_daycare_perk", "grooming_discount_eligibility", "hotel_quote_actions", "estimate", "estimate_items", "estimates"].map((key) => qc.invalidateQueries({ queryKey: [key] })));
    toast.success("Groom updated successfully");
  }
  return (
    <div className="mt-2 space-y-2 text-xs">
      <div className="flex items-center gap-1.5 font-semibold text-sk-green">
        <Gift className="h-4 w-4" />
        {request.daycare_free_groom_applied ? "Monthly daycare free groom reserved · package R0" : q.isLoading ? "Checking monthly free groom…" : q.isError ? "Could not check monthly free groom" : q.data ? "Monthly daycare free groom available" : "No monthly free groom available for this date"}
      </div>
      {!locked && (
        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2">
            <Checkbox checked={request.daycare_free_groom_applied ?? false} disabled={saving || q.isLoading || q.isError || (!q.data && !request.daycare_free_groom_applied)} onCheckedChange={(v) => save(v === true, day)} />
            Use monthly free groom
          </label>
          <label className="flex items-center gap-2 text-muted-foreground">
            Groom date
            <input type="date" aria-label={`Free-groom date for ${request.pet_name ?? "pet"}`} value={day} min={request.window_start ?? undefined} max={request.window_end ?? undefined} disabled={saving} onChange={(e) => save(request.use_daycare_free_groom ?? true, e.target.value)} className="h-8 rounded-md border border-input bg-background px-2 text-foreground" />
          </label>
          {saving && <Loader2 className="h-4 w-4 animate-spin" />}
        </div>
      )}
      {request.daycare_free_groom_applied && <p className="text-muted-foreground">Package included; separately charged extras remain payable. Reserved for {day}.</p>}
    </div>
  );
}