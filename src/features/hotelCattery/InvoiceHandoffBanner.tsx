import { Link } from "react-router-dom";
import { BellRing, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useHotelInvoiceHandoff } from "./useHotelInvoiceHandoff";
import { readyToInvoice } from "./invoiceHandoff";

export function InvoiceHandoffBanner({ tenantId }: { tenantId: string | null | undefined }) {
  const query = useHotelInvoiceHandoff(tenantId);
  if (query.isError) return <p role="alert" className="text-sm text-destructive">Could not check accepted quotes awaiting invoices. <Button variant="outline" size="sm" onClick={() => query.refetch()}>Retry</Button></p>;
  const rows = (query.data ?? []).filter(b => b.billingVisible && readyToInvoice(b));
  if (!rows.length) return null;
  return <section aria-label="Accepted quotes awaiting invoice" className="space-y-3 border-y border-primary bg-primary/5 px-4 py-4">
    <h2 className="flex items-center gap-2 text-lg font-bold"><BellRing className="h-5 w-5 text-primary" />{rows.length} accepted {rows.length === 1 ? "quote ready" : "quotes ready"} to invoice</h2>
    <div className="divide-y divide-border">{rows.map(b => <div key={b.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
      <div className="min-w-0"><p className="font-semibold">{b.customer?.full_name ?? "Customer"} · {b.booking_pets.map(p => p.pet?.name).filter(Boolean).join(", ")}</p>
        <p className="text-sm text-muted-foreground">{b.review?.estimate?.estimate_number} · {new Intl.NumberFormat("en-ZA", { style: "currency", currency: "ZAR" }).format(Number(b.review?.estimate?.total ?? 0))} · {b.booking_number}</p></div>
      <Button asChild><Link to={`/admin/bookings/${b.id}`} state={{ from: "/admin/hotel-cattery/pipeline" }}>Review &amp; issue invoice<ArrowRight className="ml-2 h-4 w-4" /></Link></Button>
    </div>)}</div>
  </section>;
}