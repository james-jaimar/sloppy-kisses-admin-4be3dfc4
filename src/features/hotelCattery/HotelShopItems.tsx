import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Minus, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import type { HotelShopItem } from "./quoteAdditions";

export function HotelShopItems({ tenantId, items, onChange, disabled = false }: {
  tenantId: string; items: HotelShopItem[]; onChange: (items: HotelShopItem[]) => void; disabled?: boolean;
}) {
  const [search, setSearch] = useState("");
  const [term, setTerm] = useState("");
  useEffect(() => { const timer = setTimeout(() => setTerm(search.trim().replace(/[%,()"']/g, " ").trim()), 250); return () => clearTimeout(timer); }, [search]);
  const products = useQuery({
    queryKey: ["hotel_shop_search", tenantId, term], enabled: !disabled && term.length >= 2,
    queryFn: async ({ signal }) => {
      const { data, error } = await supabase.from("products")
        .select("id,name,variant_label,size_pack,sku,sell_price")
        .eq("tenant_id", tenantId).eq("active", true)
        .or(`name.ilike.%${term}%,sku.ilike.%${term}%,barcode.ilike.%${term}%,external_code.ilike.%${term}%`)
        .order("name").limit(20).abortSignal(signal);
      if (error) throw error;
      return data ?? [];
    }, staleTime: 60000,
  });
  function quantity(id: string, value: number) {
    if (Number.isFinite(value) && value > 0) onChange(items.map(item => item.product_id === id ? { ...item, quantity: value } : item));
  }
  return <div className="space-y-3" aria-label="Shop items">
    <h3 className="text-sm font-semibold">Shop items</h3>
    <input className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm" aria-label="Search shop items" placeholder="Search by name, SKU or barcode" value={search} disabled={disabled} onChange={e => setSearch(e.target.value)} />
    {search.trim() && term.length >= 2 && <div className="max-h-52 overflow-auto rounded-md border border-border bg-background">
      {products.isFetching && <p className="p-3 text-sm text-muted-foreground" role="status">Searching…</p>}
      {products.isError && <p className="p-3 text-sm text-destructive">Could not load shop items. <Button type="button" variant="outline" size="sm" onClick={() => products.refetch()}>Retry</Button></p>}
      {!products.isFetching && !products.isError && !products.data?.length && <p className="p-3 text-sm text-muted-foreground">No shop items found</p>}
      {products.data?.map(product => <Button type="button" variant="ghost" key={product.id} className="h-auto w-full justify-between gap-3 whitespace-normal rounded-none px-3 py-2 text-left" onClick={() => {
        const existing = items.find(item => item.product_id === product.id);
        if (existing) quantity(product.id, existing.quantity + 1);
        else onChange([...items, { product_id: product.id, description: [product.name, product.variant_label, product.size_pack].filter(Boolean).join(" "), quantity: 1, unit_price: Number(product.sell_price ?? 0) }]);
        setSearch(""); setTerm("");
      }}><span className="min-w-0 break-words">{product.name}{product.sku && <span className="ml-2 text-xs text-muted-foreground">{product.sku}</span>}</span><span className="shrink-0">R{Number(product.sell_price ?? 0).toFixed(2)}</span></Button>)}
    </div>}
    {items.map(item => <div key={item.product_id} className="flex flex-wrap items-center gap-2 border-b border-border pb-2 text-sm">
      <span className="min-w-0 flex-1 basis-36 break-words">{item.description}<span className="block text-xs text-muted-foreground">R{item.unit_price.toFixed(2)} each</span></span>
      <div className="flex items-center gap-1">
        <Button type="button" variant="outline" size="icon" className="h-8 w-8" disabled={disabled || item.quantity <= 1} aria-label={`Fewer ${item.description}`} onClick={() => quantity(item.product_id, item.quantity - 1)}><Minus className="h-3 w-3" /></Button>
        <input type="number" min="1" step="1" aria-label={`Quantity for ${item.description}`} className="h-8 w-14 rounded-md border border-input bg-background text-center" value={item.quantity} disabled={disabled} onChange={e => quantity(item.product_id, Number(e.target.value))} />
        <Button type="button" variant="outline" size="icon" className="h-8 w-8" disabled={disabled} aria-label={`More ${item.description}`} onClick={() => quantity(item.product_id, item.quantity + 1)}><Plus className="h-3 w-3" /></Button>
      </div>
      <span className="w-24 text-right font-medium">R{(item.quantity * item.unit_price).toFixed(2)}</span>
      <Button type="button" variant="ghost" size="icon" className="h-8 w-8" disabled={disabled} aria-label={`Remove ${item.description}`} onClick={() => onChange(items.filter(row => row.product_id !== item.product_id))}><Trash2 className="h-4 w-4" /></Button>
    </div>)}
  </div>;
}