import { useState } from "react";
import { format } from "date-fns";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { Download, FileText, CalendarDays } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { supabase } from "@/lib/supabase/client";
import { downloadInvoicePdf } from "@/features/invoices/pdf";
import { useCurrentUser } from "@/lib/tenant/TenantContext";
import type { EmailLogRow } from "./queries";

export function EmailViewer({ delivery, fallback }: { delivery?: EmailLogRow | null; fallback?: string | null }) {
  const [plain, setPlain] = useState(false);
  const attachments = Array.isArray(delivery?.attachments) ? delivery.attachments : [];
  return <div className="space-y-3">
    {delivery?.body_html && <div className="space-y-1 break-words text-sm">
      <div><span className="text-muted-foreground">Subject: </span>{delivery.subject}</div>
      <div><span className="text-muted-foreground">To: </span>{delivery.to_email}</div>
      {delivery.sent_at && <div className="text-muted-foreground">Sent {format(new Date(delivery.sent_at), "d MMM yyyy HH:mm")}</div>}
    </div>}
    {delivery?.from_email && <div className="break-words text-sm"><span className="text-muted-foreground">From: </span>{delivery.from_email}</div>}
    {delivery?.body_html ? <>
      <div className="flex gap-1">
        <Button size="sm" variant={!plain ? "secondary" : "ghost"} onClick={() => setPlain(false)}>Email</Button>
        <Button size="sm" variant={plain ? "secondary" : "ghost"} onClick={() => setPlain(true)}>Plain text</Button>
      </div>
      {plain ? <pre className="whitespace-pre-wrap break-words rounded-md border border-border bg-muted/30 p-3 text-sm">{delivery.body_text}</pre>
        : <iframe title="Sent email preview" sandbox="" referrerPolicy="no-referrer" className="h-[480px] w-full rounded-md border border-border bg-background" srcDoc={`<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src https: data:; style-src 'unsafe-inline'; font-src https:; base-uri 'none'; form-action 'none'">${delivery.body_html}`} />}
    </> : <>
      <p className="text-sm text-muted-foreground">The original formatted email was not saved for this message.</p>
      <pre className="whitespace-pre-wrap break-words rounded-md border border-border bg-muted/30 p-3 text-sm">{delivery?.body_text ?? fallback ?? "No email body available."}</pre>
    </>}
    {attachments.length > 0 && <div className="flex flex-wrap gap-2 text-sm text-muted-foreground">{attachments.map((item, i) => {
      const filename = item && typeof item === "object" && !Array.isArray(item) ? item.filename : null;
      return typeof filename === "string" ? <span key={i} className="inline-flex items-center gap-1"><FileText className="h-4 w-4" />{filename}</span> : null;
    })}</div>}
  </div>;
}

export function EmailRelatedRecords({ tenantId, invoiceId, bookingId }: { tenantId: string; invoiceId?: string | null; bookingId?: string | null }) {
  const { hasPermission } = useCurrentUser();
  const [downloading, setDownloading] = useState(false);
  const invoice = useQuery({
    queryKey: ["comms-invoice", tenantId, invoiceId], enabled: Boolean(invoiceId && hasPermission("invoices.view")),
    queryFn: async () => {
      const { data, error } = await supabase.from("invoices").select("id,invoice_number").eq("tenant_id", tenantId).eq("id", invoiceId as string).maybeSingle();
      if (error) throw error; return data;
    },
  });
  const booking = useQuery({
    queryKey: ["comms-booking", tenantId, bookingId], enabled: Boolean(bookingId && hasPermission("bookings.view")),
    queryFn: async () => {
      const { data, error } = await supabase.from("bookings").select("id,booking_number").eq("tenant_id", tenantId).eq("id", bookingId as string).maybeSingle();
      if (error) throw error; return data;
    },
  });
  return <div className="flex flex-wrap gap-2">
    {invoice.data && <>
      <Button variant="outline" size="sm" asChild><Link to={`/admin/invoices/${invoice.data.id}`}><FileText className="h-4 w-4" />{invoice.data.invoice_number}</Link></Button>
      <Button variant="outline" size="sm" disabled={downloading} onClick={async () => {
        if (!invoice.data) return; setDownloading(true);
        try { await downloadInvoicePdf(invoice.data.id, `${invoice.data.invoice_number}.pdf`); }
        catch (e) { toast.error(e instanceof Error ? e.message : "Could not download invoice"); }
        finally { setDownloading(false); }
      }}><Download className="h-4 w-4" />{downloading ? "Downloading…" : "Download current invoice PDF"}</Button>
    </>}
    {booking.data && <Button variant="outline" size="sm" asChild><Link to={`/admin/bookings/${booking.data.id}`}><CalendarDays className="h-4 w-4" />{booking.data.booking_number}</Link></Button>}
    {(invoice.isError || booking.isError) && <p className="text-sm text-destructive">Could not load linked records.</p>}
  </div>;
}