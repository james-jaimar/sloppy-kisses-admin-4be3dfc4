import { useId, useState } from "react";
import { Loader2, Minus, Plus, Save, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { fmtZar } from "./status";

type LineDraft = { description: string; quantity: number; unit_price: number; vat_rate: number; discount_pct: number; vat_inclusive: boolean };

function NumberField({ label, value, onChange, max, disabled }: {
  label: string; value: number; onChange: (value: number) => void; max?: number; disabled: boolean;
}) {
  // Keep the typed string intact: converting every keystroke to a number loses trailing decimals.
  const inputId = useId();
  const [text, setText] = useState(String(value));
  function change(next: string) {
    setText(next);
    onChange(Number(next));
  }
  function step(direction: number) {
    change(String(Math.min(max ?? Infinity, Math.max(0, Math.round((Number(text) + direction) * 100) / 100))));
  }
  return (
    <div className="min-w-0 space-y-1.5">
      <label htmlFor={inputId} className="block text-xs font-medium text-muted-foreground">{label}</label>
      <div className="flex items-center gap-1">
        <Button type="button" variant="outline" size="icon" className="h-10 w-8 shrink-0" aria-label={`Decrease ${label}`} title={`Decrease ${label}`} disabled={disabled || Number(text) <= 0} onClick={() => step(-1)}><Minus /></Button>
        <Input id={inputId} aria-label={label} type="number" min={0} max={max} step="any" value={text} disabled={disabled}
          onChange={(event) => change(event.target.value)} className="min-w-0 px-2 text-right tabular-nums" />
        <Button type="button" variant="outline" size="icon" className="h-10 w-8 shrink-0" aria-label={`Increase ${label}`} title={`Increase ${label}`} disabled={disabled || (max !== undefined && Number(text) >= max)} onClick={() => step(1)}><Plus /></Button>
      </div>
    </div>
  );
}

export function LineEditor({ draft, setDraft, onCancel, onSave, pending }: {
  draft: LineDraft; setDraft: (draft: LineDraft) => void; onCancel: () => void; onSave: () => void; pending: boolean;
}) {
  const gross = Number(draft.quantity) * Number(draft.unit_price);
  const discounted = gross - gross * (Number(draft.discount_pct) || 0) / 100;
  const net = draft.vat_inclusive ? discounted / (1 + (Number(draft.vat_rate) || 0) / 100) : discounted;
  return (
    <tr className="bg-muted/60">
      <td colSpan={7} className="p-4">
        <form aria-label="Invoice line" onSubmit={(event) => { event.preventDefault(); if (!pending) onSave(); }} className="space-y-4">
          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-muted-foreground">Description</span>
            <Input autoFocus aria-label="Description" required value={draft.description} disabled={pending}
              onChange={(event) => setDraft({ ...draft, description: event.target.value })} />
          </label>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <NumberField label="Quantity" value={draft.quantity} disabled={pending} onChange={(quantity) => setDraft({ ...draft, quantity })} />
            <NumberField label="Unit price (ZAR)" value={draft.unit_price} disabled={pending} onChange={(unit_price) => setDraft({ ...draft, unit_price })} />
            <NumberField label="Discount (%)" value={draft.discount_pct} max={100} disabled={pending} onChange={(discount_pct) => setDraft({ ...draft, discount_pct })} />
            <NumberField label="VAT (%)" value={draft.vat_rate} max={100} disabled={pending} onChange={(vat_rate) => setDraft({ ...draft, vat_rate })} />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="inline-flex items-center gap-2 text-sm text-muted-foreground">
              <input type="checkbox" checked={draft.vat_inclusive} disabled={pending} onChange={(event) => setDraft({ ...draft, vat_inclusive: event.target.checked })} />
              Unit price includes VAT
            </label>
            <div className="text-sm tabular-nums text-muted-foreground">Total <span className="font-semibold text-foreground">{fmtZar(net)}</span></div>
            <div className="flex gap-2">
              <Button type="submit" size="sm" disabled={pending}>{pending ? <Loader2 className="animate-spin" /> : <Save />} Save</Button>
              <Button type="button" variant="outline" size="sm" disabled={pending} onClick={onCancel}><X /> Cancel</Button>
            </div>
          </div>
        </form>
      </td>
    </tr>
  );
}
