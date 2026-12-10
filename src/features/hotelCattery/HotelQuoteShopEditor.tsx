import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { HotelShopItems } from "./HotelShopItems";
import { hotelShopPayload, type HotelShopItem } from "./quoteAdditions";
import { useHotelReviewAction } from "./reviewQueries";

export function HotelQuoteShopEditor({ tenantId, bookingId, estimateId, onClose }: { tenantId: string; bookingId: string; estimateId: string; onClose: () => void }) {
  const [draft, setDraft] = useState<HotelShopItem[] | null>(null);
  const action = useHotelReviewAction(bookingId);
  const qc = useQueryClient();
  const existing = useQuery({ queryKey: ["hotel_quote_shop_items", tenantId, estimateId], queryFn: async () => {
    const { data, error } = await supabase.from("estimate_items").select("product_id,description,quantity,unit_price").eq("tenant_id", tenantId).eq("estimate_id", estimateId).not("product_id", "is", null).order("sort_order");
    if (error) throw error;
    const rows: HotelShopItem[] = [];
    for (const item of data ?? []) {
      if (!item.product_id) continue;
      const match = rows.find(row => row.product_id === item.product_id);
      if (match) match.quantity += Number(item.quantity);
      else rows.push({ product_id: item.product_id, description: item.description, quantity: Number(item.quantity), unit_price: Number(item.unit_price) });
    }
    return rows;
  }});
  const items = draft ?? existing.data ?? [];
  async function save() {
    try {
      await action.mutateAsync({ action: "shop_items", data: { estimate_id: estimateId, items: hotelShopPayload(items) } });
      await Promise.all(["estimate", "estimate_items", "hotel_quote_shop_items"].map(key => qc.invalidateQueries({ queryKey: [key] })));
      toast.success("Shop items saved"); onClose();
    } catch (error) { toast.error(error instanceof Error ? error.message : "Could not save shop items"); }
  }
  return <div className="space-y-3 border-t border-border pt-4">
    {existing.isLoading ? <p className="text-sm text-muted-foreground" role="status">Loading shop items…</p> : existing.isError ? <p className="text-sm text-destructive">Could not load shop items. <Button variant="outline" onClick={() => existing.refetch()}>Retry</Button></p> : <HotelShopItems tenantId={tenantId} items={items} onChange={setDraft} disabled={action.isPending} />}
    <div className="flex justify-end gap-2"><Button type="button" variant="outline" disabled={action.isPending} onClick={onClose}>Cancel</Button><Button type="button" disabled={existing.isLoading || existing.isError || action.isPending || draft === null} onClick={save}>{action.isPending ? "Saving…" : "Save shop items"}</Button></div>
  </div>;
}