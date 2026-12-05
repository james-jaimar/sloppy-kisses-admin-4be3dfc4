import { Link } from "react-router-dom";
import { BellRing } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useHotelInvoiceHandoff } from "./useHotelInvoiceHandoff";
import { readyToInvoice } from "./invoiceHandoff";

export function InvoiceHandoffButton({ tenantId }: { tenantId: string | null | undefined }) {
  const query = useHotelInvoiceHandoff(tenantId);
  if (query.isError) return <Button variant="outline" size="sm" onClick={() => query.refetch()}>Retry invoice check</Button>;
  const count = (query.data ?? []).filter(b => b.billingVisible && readyToInvoice(b)).length;
  if (!count) return null;
  return <Button variant="outline" asChild>
    <Link to="/admin/hotel-cattery/pipeline?stage=ready_to_invoice">
      <BellRing className="mr-2 h-4 w-4 text-primary" />Ready to invoice
      <span className="ml-2 rounded-full bg-primary px-2 py-0.5 text-xs font-bold tabular-nums text-primary-foreground">{count}</span>
    </Link>
  </Button>;
}