import { format } from "date-fns";
import { CheckCircle2, Send, XCircle } from "lucide-react";
import { toast } from "sonner";
import { useCancelNotification, useClearNotificationWarning, useResendNotification, useEmailDelivery, type NotificationEvent } from "./queries";
import { EmailViewer, EmailRelatedRecords } from "./EmailViewer";
import { useCurrentUser } from "@/lib/tenant/TenantContext";
import { Button } from "@/components/ui/button";
import { ModalShell } from "@/components/modals/ModalShell";

interface Props {
  tenantId: string;
  event: NotificationEvent;
  onClose: () => void;
}

export function CommsEventDrawer({ tenantId, event, onClose }: Props) {
  const { hasPermission } = useCurrentUser();
  const canSend = hasPermission("comms.send");
  const resend = useResendNotification(tenantId);
  const cancel = useCancelNotification(tenantId);
  const clear = useClearNotificationWarning(tenantId);
  const busy = resend.isPending || cancel.isPending || clear.isPending;
  const delivery = useEmailDelivery(tenantId, { eventId: event.id, recipient: event.recipient_email ?? event.customer?.email });

  return (
    <ModalShell title={event.subject ?? "(no subject)"} subtitle={`${event.channel} · ${event.event_type}`} onClose={busy ? undefined : onClose} closeOnBackdrop wide>
        <div className="space-y-4 p-5 text-sm">
          <Row label="Status">{event.status}{event.error ? ` — ${event.error}` : ""}</Row>
          <Row label="Recipient">{event.recipient_email ?? event.recipient_phone ?? event.customer?.email ?? "—"}</Row>
          <Row label="Created">{format(new Date(event.created_at), "d MMM yyyy HH:mm")}</Row>
          {event.sent_at && <Row label="Sent">{format(new Date(event.sent_at), "d MMM yyyy HH:mm")}</Row>}
          {event.template_key && <Row label="Template">{event.template_key}</Row>}
          {event.provider_message_id && <Row label="Provider msg id">{event.provider_message_id}</Row>}
          <EmailRelatedRecords tenantId={tenantId} invoiceId={event.invoice_id} bookingId={event.booking_id} />
          {delivery.isLoading ? <p className="text-muted-foreground">Loading email…</p> : delivery.isError ? <p className="text-destructive">Could not load email.</p> : event.channel === "email" ? <EmailViewer delivery={delivery.data} fallback={event.body_rendered} /> : <pre className="whitespace-pre-wrap break-words">{event.body_rendered ?? "No message body available."}</pre>}

          {canSend && (
            <div className="flex flex-wrap gap-2 border-t border-border pt-4">
              <Button
                disabled={busy || event.status === "pending"}
                onClick={async () => { try { const status = await resend.mutateAsync(event.id); toast.success(status === "sent" ? "Email resent" : "Queued for resend"); onClose(); } catch (e: any) { toast.error(e?.message); } }}
                >
                <Send className="h-4 w-4" /> {resend.isPending ? "Sending…" : "Resend"}
              </Button>
              {event.status === "failed" && (
                <Button variant="outline" disabled={busy}
                  onClick={async () => { try { await clear.mutateAsync(event.id); toast.success("Warning cleared; message retained in All"); onClose(); } catch (e: any) { toast.error(e?.message); } }}>
                  <CheckCircle2 className="h-4 w-4" /> {clear.isPending ? "Clearing…" : "Clear warning"}
                </Button>
              )}
              {event.status === "pending" && (
                <Button variant="outline"
                  disabled={busy}
                  onClick={async () => { try { await cancel.mutateAsync(event.id); toast.success("Cancelled"); onClose(); } catch (e: any) { toast.error(e?.message); } }}
                  >
                  <XCircle className="h-4 w-4" /> Cancel send
                </Button>
              )}
            </div>
          )}
        </div>
    </ModalShell>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-3 gap-3">
      <div className="text-xs uppercase tracking-wide text-muted-foreground">{label}</div>
      <div className="col-span-2">{children}</div>
    </div>
  );
}