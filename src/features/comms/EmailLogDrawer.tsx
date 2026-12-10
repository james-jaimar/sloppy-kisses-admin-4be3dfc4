import { ModalShell } from "@/components/modals/ModalShell";
import { EmailViewer, EmailRelatedRecords } from "./EmailViewer";
import { useEmailDelivery, type EmailLogRow } from "./queries";

export function EmailLogDrawer({ tenantId, email, onClose }: { tenantId: string; email: EmailLogRow; onClose: () => void }) {
  const delivery = useEmailDelivery(tenantId, { logId: email.id });
  return <ModalShell title={email.subject ?? "Email"} subtitle={`${email.status} · ${email.to_email}`} onClose={onClose} closeOnBackdrop wide>
    <div className="space-y-4 p-5">
      <EmailRelatedRecords tenantId={tenantId} invoiceId={email.invoice_id} bookingId={email.booking_id} />
      {email.error_message && <p className="text-sm text-destructive">{email.error_message}</p>}
      {delivery.isLoading ? <p className="text-sm text-muted-foreground">Loading email…</p> : delivery.isError ? <p className="text-sm text-destructive">Could not load email.</p> : <EmailViewer delivery={delivery.data} />}
    </div>
  </ModalShell>;
}