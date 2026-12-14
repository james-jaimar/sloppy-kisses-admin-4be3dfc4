import type { PaymentFlagStatus } from "@/features/shared/payments/paymentFlags";

export function paymentCardTone(status?: PaymentFlagStatus) {
  switch (status) {
    case "paid": return "bg-sk-green-soft border-sk-green/50 border-l-4";
    case "unpaid": return "bg-sk-orange-soft border-sk-orange/50 border-l-4";
    case "overdue": return "bg-sk-red-soft border-destructive/50 border-l-4";
    default: return "bg-card border-border";
  }
}