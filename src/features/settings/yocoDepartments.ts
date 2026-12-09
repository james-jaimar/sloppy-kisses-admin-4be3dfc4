export const YOCO_DEPARTMENTS = [
  { code: "grooming_inhouse", label: "Parlour grooming" },
  { code: "grooming_mobile", label: "Mobile grooming" },
  { code: "hotel", label: "Hotel & Cattery" },
  { code: "daycare", label: "Daycare" },
  { code: "transport", label: "Pickup & drop-off" },
  { code: "retail", label: "Shop & stock" },
  { code: "other", label: "Other / manual invoices" },
] as const;

export function selectedYocoDepartments(settings?: Record<string, unknown>): string[] {
  const selected = settings?.payment_link_departments;
  return Array.isArray(selected)
    ? YOCO_DEPARTMENTS.filter(d => selected.includes(d.code)).map(d => d.code)
    : YOCO_DEPARTMENTS.map(d => d.code);
}