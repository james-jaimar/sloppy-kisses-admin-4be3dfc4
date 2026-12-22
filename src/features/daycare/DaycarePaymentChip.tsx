import { useState } from "react";
import { Link } from "react-router-dom";
import { AlertCircle, BadgeCheck, CircleDollarSign, CreditCard } from "lucide-react";
import { Can } from "@/components/auth/Can";
import { TakePaymentDialog } from "@/features/invoices/TakePaymentDialog";
import { fmtZar } from "@/features/invoices/status";
import type { DaycarePaymentStatus } from "./paymentStatus";

const META = {
  paid: { label: "Paid", className: "bg-sk-green-soft text-sk-green", Icon: BadgeCheck },
  unpaid: { label: "Unpaid", className: "bg-sk-orange-soft text-sk-orange", Icon: CircleDollarSign },
  overdue: { label: "Overdue", className: "bg-destructive/10 text-destructive", Icon: AlertCircle },
  draft: { label: "Not invoiced", className: "bg-muted text-muted-foreground", Icon: CircleDollarSign },
  none: { label: "Not invoiced", className: "bg-muted text-muted-foreground", Icon: CircleDollarSign },
  unavailable: { label: "Balance unavailable", className: "bg-muted text-muted-foreground", Icon: AlertCircle },
  loading: { label: "Loading balance…", className: "bg-muted text-muted-foreground", Icon: CircleDollarSign },
} as const;

function dueLabel(date: string) {
  return new Date(`${date}T12:00:00`).toLocaleDateString("en-ZA", { day: "2-digit", month: "short", year: "numeric" });
}

export function DaycarePaymentChip({
  tenantId,
  customerId,
  payment,
  compact = false,
}: {
  tenantId: string;
  customerId: string;
  payment?: DaycarePaymentStatus;
  compact?: boolean;
}) {
  const [paymentOpen, setPaymentOpen] = useState(false);
  if (!payment) return null;
  const meta = META[payment.status];
  const { Icon } = meta;
  const amount = ["unpaid", "overdue"].includes(payment.status) ? ` ${fmtZar(payment.balanceDue)}` : "";
  const periods = payment.periodStarts ?? (payment.periodStart ? [payment.periodStart] : []);
  const periodLabel = periods.map((period) => new Date(`${period}T12:00:00`).toLocaleDateString("en-ZA", {
    month: "short", year: "numeric",
  })).join(" / ");
  const invoiceLabel = payment.invoiceNumber
    ? `${payment.invoiceNumber}${payment.invoiceCount > 1 ? ` +${payment.invoiceCount - 1}` : ""}`
    : null;
  const title = [
    "Daycare invoices only",
    periodLabel ? `Daycare for ${periodLabel}` : null,
    invoiceLabel ? `Invoice ${invoiceLabel}` : null,
    payment.dueDate ? `Due ${dueLabel(payment.dueDate)}` : null,
    amount ? `Outstanding${amount}` : null,
  ].filter(Boolean).join(" · ");

  const chip = (
    <span
      className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-bold ${meta.className}`}
      title={title}
    >
      <Icon className="h-3.5 w-3.5" />
      {periodLabel && `${periodLabel}: `}{meta.label}{amount}
    </span>
  );

  return (
    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
      {payment.invoiceId ? (
        <Link to={`/admin/invoices/${payment.invoiceId}`} aria-label={`View daycare invoice ${payment.invoiceNumber ?? ""}`}>
          {chip}
        </Link>
      ) : chip}
      {!compact && invoiceLabel && (
        <span className="text-[11px] text-muted-foreground">
          {invoiceLabel}{payment.dueDate && ["unpaid", "overdue"].includes(payment.status) ? ` · due ${dueLabel(payment.dueDate)}` : ""}
        </span>
      )}
      {["unpaid", "overdue"].includes(payment.status) && (
        <Can code="payments.create">
          <button
            type="button"
            aria-label={`Take payment for daycare invoice ${payment.invoiceNumber ?? ""}`}
            onClick={() => setPaymentOpen(true)}
            className="inline-flex items-center gap-1 rounded-md border border-border bg-white px-2 py-1 text-[11px] font-semibold hover:bg-sk-surface-muted"
          >
            <CreditCard className="h-3.5 w-3.5" /> {compact ? "Pay" : "Take payment"}
          </button>
        </Can>
      )}
      {paymentOpen && (
        <TakePaymentDialog tenantId={tenantId} presetCustomerId={customerId} onClose={() => setPaymentOpen(false)} />
      )}
    </div>
  );
}
