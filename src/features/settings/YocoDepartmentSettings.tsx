import { Checkbox } from "@/components/ui/checkbox";
import { selectedYocoDepartments, YOCO_DEPARTMENTS } from "./yocoDepartments";

export function YocoDepartmentSettings({ settings, disabled, onChange }: {
  settings?: Record<string, unknown>;
  disabled: boolean;
  onChange: (departments: string[]) => void;
}) {
  const selected = selectedYocoDepartments(settings);
  return <fieldset className="mt-5 border-t border-border pt-4" disabled={disabled}>
    <legend className="float-left mb-3 w-full text-sm font-semibold">Yoco online payments by department</legend>
    <div className="grid clear-both gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {YOCO_DEPARTMENTS.map(d => <label key={d.code} className="flex items-center gap-2 text-sm">
        <Checkbox aria-label={d.label} disabled={disabled} checked={selected.includes(d.code)}
          onCheckedChange={checked => onChange(checked === true ? [...selected, d.code] : selected.filter(code => code !== d.code))} />
        {d.label}
      </label>)}
    </div>
  </fieldset>;
}