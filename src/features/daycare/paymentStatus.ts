import { invoiceState, type DeskInvoice } from "@/features/shared/payments/invoiceSummary";
import type { PaymentFlagStatus } from "@/features/shared/payments/paymentFlags";

export interface DaycareInvoice extends DeskInvoice {
  billing_period_start: string | null;
}

export interface DaycarePaymentStatus {
  status: PaymentFlagStatus;
  invoiceId: string | null;
  invoiceNumber: string | null;
  balanceDue: number;
  dueDate: string | null;
  periodStart: string | null;
  periodStarts?: string[];
  invoiceCount: number;
}

export function johannesburgToday(now = new Date()) {
  return now.toLocaleDateString("en-CA", { timeZone: "Africa/Johannesburg" });
}

function blank(status: PaymentFlagStatus): DaycarePaymentStatus {
  return {
    status,
    invoiceId: null,
    invoiceNumber: null,
    balanceDue: 0,
    dueDate: null,
    periodStart: null,
    invoiceCount: 0,
  };
}

function fromInvoice(
  status: PaymentFlagStatus,
  invoice: DaycareInvoice,
  invoices: DaycareInvoice[],
  balanceDue = 0,
): DaycarePaymentStatus {
  return {
    status,
    invoiceId: invoice.id,
    invoiceNumber: invoice.invoice_number,
    balanceDue,
    dueDate: invoice.due_date,
    periodStart: invoice.billing_period_start,
    periodStarts: [...new Set(invoices.map((inv) => inv.billing_period_start).filter(Boolean))].sort(),
    invoiceCount: invoices.length,
  };
}

const byOldestDue = (a: DaycareInvoice, b: DaycareInvoice) =>
  (a.due_date ?? "9999-12-31").localeCompare(b.due_date ?? "9999-12-31")
  || (a.billing_period_start ?? "").localeCompare(b.billing_period_start ?? "")
  || a.id.localeCompare(b.id);

const byNewestPeriod = (a: DaycareInvoice, b: DaycareInvoice) =>
  (b.billing_period_start ?? "").localeCompare(a.billing_period_start ?? "")
  || b.id.localeCompare(a.id);

/**
 * Monthly daycare invoices only. Any outstanding daycare debt determines the flag;
 * otherwise a current/future paid invoice is green and a current draft is grey.
 */
export function summarizeDaycarePayments(
  invoices: DaycareInvoice[],
  customerIds: string[],
  today = johannesburgToday(),
): Record<string, DaycarePaymentStatus> {
  const currentPeriod = `${today.slice(0, 7)}-01`;
  const result: Record<string, DaycarePaymentStatus> = {};

  for (const customerId of customerIds) {
    const rows = invoices.filter((inv) => inv.customer_id === customerId && inv.status !== "cancelled");
    if (!rows.length) {
      result[customerId] = blank("none");
      continue;
    }
    if (rows.some((inv) => invoiceState(inv) === "unavailable")) {
      result[customerId] = blank("unavailable");
      continue;
    }

    const outstanding = rows.filter((inv) => invoiceState(inv) === "outstanding").sort(byOldestDue);
    if (outstanding.length) {
      const balanceDue = Math.round(outstanding.reduce((sum, inv) => sum + Number(inv.balance_due) * 100, 0)) / 100;
      const overdue = outstanding.some((inv) => Boolean(inv.due_date && inv.due_date < today));
      result[customerId] = fromInvoice(overdue ? "overdue" : "unpaid", outstanding[0], outstanding, balanceDue);
      continue;
    }

    const currentDraft = rows
      .filter((inv) => invoiceState(inv) === "draft" && inv.billing_period_start === currentPeriod)
      .sort(byNewestPeriod)[0];
    if (currentDraft) {
      result[customerId] = fromInvoice("draft", currentDraft, [currentDraft]);
      continue;
    }

    const paid = rows
      .filter((inv) => invoiceState(inv) === "paid" && (inv.billing_period_start ?? "") >= currentPeriod)
      .sort(byNewestPeriod)[0];
    if (paid) {
      result[customerId] = fromInvoice("paid", paid, [paid]);
      continue;
    }

    const futureDraft = rows
      .filter((inv) => invoiceState(inv) === "draft" && (inv.billing_period_start ?? "") > currentPeriod)
      .sort(byNewestPeriod)[0];
    result[customerId] = futureDraft ? fromInvoice("draft", futureDraft, [futureDraft]) : blank("none");
  }

  return result;
}
