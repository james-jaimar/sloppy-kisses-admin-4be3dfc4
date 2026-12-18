import { Button } from "@/components/ui/button";
import { switchStayDiscount, type StayDiscount } from "./stayDiscount";

export function StayDiscountFields({ value, reason, base, longStayPct, onChange, idPrefix = "hotel", label = "Discount on stay", reasonLabel = "Reason (shown on quote & invoice)", reasonPlaceholder = "e.g. in lieu of daycare" }: {
  value: StayDiscount;
  reason: string;
  base: number;
  longStayPct: number;
  onChange: (value: StayDiscount, reason: string) => void;
  idPrefix?: string;
  label?: string;
  reasonLabel?: string;
  reasonPlaceholder?: string;
}) {
  return <div className="grid gap-3 sm:grid-cols-[12rem_minmax(0,1fr)]">
    <div>
      <div className="mb-1 flex items-center justify-between gap-2">
        <label htmlFor={`${idPrefix}-stay-discount`} className="text-xs font-medium">{label}</label>
        <div className="flex gap-1" role="group" aria-label="Stay discount type">
          {(["amount", "percentage"] as const).map(mode => <Button key={mode} type="button" size="sm"
            variant={value.mode === mode ? "default" : "outline"} className="h-7 min-w-8 px-2"
            aria-label={mode === "amount" ? "Discount in Rand" : "Discount in percentage"}
            aria-pressed={value.mode === mode} disabled={base <= 0 && mode !== value.mode}
            onClick={() => onChange(switchStayDiscount(value, mode, base, longStayPct), reason)}>
            {mode === "amount" ? "R" : "%"}
          </Button>)}
        </div>
      </div>
      <input id={`${idPrefix}-stay-discount`} type="number" min={0} max={value.mode === "percentage" ? 100 : undefined}
        step={value.mode === "amount" ? "0.01" : "any"}
        value={(value.mode === "amount" ? value.amount : Number(value.percentage.toFixed(6))) || ""} placeholder="0"
        onChange={e => {
          const number = Math.max(0, Number(e.target.value) || 0);
          onChange(value.mode === "amount" ? { ...value, amount: number } : { ...value, percentage: Math.min(100, number) }, reason);
        }} className="h-10 w-full rounded-lg border border-border bg-background px-3 text-sm" />
    </div>
    <div>
      <label htmlFor={`${idPrefix}-discount-reason`} className="mb-1 block text-xs font-medium">{reasonLabel}</label>
      <input id={`${idPrefix}-discount-reason`} type="text" value={reason} placeholder={reasonPlaceholder}
        onChange={e => onChange(value, e.target.value)} className="h-10 w-full rounded-lg border border-border bg-background px-3 text-sm" />
    </div>
  </div>;
}