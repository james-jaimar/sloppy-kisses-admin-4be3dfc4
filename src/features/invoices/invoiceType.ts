import { classifyLine, departmentForService, type Department, type SalesInvoice } from "@/features/reports/sales/salesByDepartment";

export const INVOICE_TYPES: { value: Department; label: string }[] = [
  { value: "daycare", label: "Daycare" },
  { value: "grooming_inhouse", label: "Grooming (parlour)" },
  { value: "grooming_mobile", label: "Mobile grooming" },
  { value: "hotel", label: "Hotel & Cattery" },
  { value: "transport", label: "Transport" },
  { value: "retail", label: "Retail" },
  { value: "other", label: "Other / unclassified" },
];

export interface InvoiceTypeEvidence {
  notes?: string | null;
  booking?: { service_type: string } | null;
  type_items?: {
    description: string | null;
    source_type: string | null;
    product_id: string | null;
    stock_movement_id: string | null;
    booking: { service_type: string } | null;
  }[];
}

/** A parent stay owns its combined invoice; otherwise use the services on its lines. */
export function invoiceTypes(invoice: InvoiceTypeEvidence): Department[] {
  const primary = departmentForService(invoice.booking?.service_type);
  if (primary) return [primary];
  const items = invoice.type_items ?? [];
  const inv: SalesInvoice = {
    id: "", invoice_number: null, issue_date: "", booking_service: null,
    lines: items.map((item) => ({ ...item, booking_service: item.booking?.service_type ?? null,
      quantity: 1, line_total: 0, vat_amount: 0 })),
  };
  const types = new Set<Department>();
  items.forEach((item, index) => {
    if (item.source_type?.startsWith("daycare_enrolment")) types.add("daycare");
    else {
      const type = classifyLine(inv.lines[index], inv);
      // Unlike the sales report, an unlinked manual line is not proof of a till sale.
      const evidence = item.product_id || item.stock_movement_id || item.booking ||
        inv.lines.some((line) => departmentForService(line.booking_service)) ||
        /day\s?care|mobile travel|travel fee|pickup|pick-up|drop-off|transport|hotel|cattery|cabana|night|^grooming/i.test(item.description ?? "");
      if (evidence) types.add(type);
    }
  });
  if (!types.size) {
    if (/^day\s?care\b/i.test(invoice.notes ?? "")) types.add("daycare");
    else if (/^retail sale\b/i.test(invoice.notes ?? "")) types.add("retail");
  }
  return types.size ? [...types] : ["other"];
}

export function matchesInvoiceType(invoice: InvoiceTypeEvidence, type: string): boolean {
  return !type || invoiceTypes(invoice).includes(type as Department);
}
