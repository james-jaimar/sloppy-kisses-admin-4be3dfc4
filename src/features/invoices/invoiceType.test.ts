import { describe, expect, it } from "vitest";
import { invoiceTypes, matchesInvoiceType, type InvoiceTypeEvidence } from "./invoiceType";
const item = (patch = {}) => ({ description: "Full package", source_type: null, product_id: null, stock_movement_id: null, booking: null, ...patch });
describe("invoice type filtering", () => {
  it.each([['daycare', 'daycare'], ['daycare_assessment', 'daycare'], ['grooming_inhouse', 'grooming_inhouse'], ['grooming_mobile', 'grooming_mobile'], ['hotel_dog', 'hotel'], ['hotel_cat', 'hotel'], ['pickup_dropoff', 'transport']])("maps %s booking invoices to %s", (service, type) => {
    expect(invoiceTypes({ booking: { service_type: service } })).toEqual([type]);
  });
  it("finds mobile invoices linked only through invoice lines", () => {
    expect(invoiceTypes({ type_items: [item({ booking: { service_type: 'grooming_mobile' } }), item({ description: 'Grooming — Nails' })] })).toEqual(['grooming_mobile']);
  });
  it("finds monthly, pro-rata and imported daycare invoices", () => {
    expect(invoiceTypes({ type_items: [item({ source_type: 'daycare_enrolment_prorata' })] })).toEqual(['daycare']);
    expect(invoiceTypes({ notes: 'Daycare — Jan 2027' })).toEqual(['daycare']);
    expect(invoiceTypes({ type_items: [item({ description: 'Daycare — January', source_type: 'legacy_xero_import' })] })).toEqual(['daycare']);
  });
  it("keeps a hotel invoice with daycare and grooming extras under hotel", () => {
    const invoice = { booking: { service_type: 'hotel_dog' }, type_items: [item({ description: 'Daycare' }), item({ booking: { service_type: 'grooming_inhouse' } })] };
    expect(matchesInvoiceType(invoice, 'daycare')).toBe(false);
    expect(matchesInvoiceType(invoice, 'hotel')).toBe(true);
  });
  it("identifies retail but does not call an unknown manual invoice retail", () => {
    expect(invoiceTypes({ type_items: [item({ product_id: 'p' })] })).toEqual(['retail']);
    expect(invoiceTypes({ notes: 'Retail sale · Front Desk' })).toEqual(['retail']);
    expect(invoiceTypes({ type_items: [item()] })).toEqual(['other']);
  });
  it("keeps mixed services discoverable without duplicating invoice rows", () => {
    const invoice: InvoiceTypeEvidence = { type_items: [item({ booking: { service_type: 'grooming_inhouse' } }), item({ booking: { service_type: 'pickup_dropoff' } })] };
    expect(matchesInvoiceType(invoice, 'grooming_inhouse')).toBe(true);
    expect(matchesInvoiceType(invoice, 'transport')).toBe(true);
    expect(matchesInvoiceType(invoice, 'daycare')).toBe(false);
    expect(matchesInvoiceType(invoice, '')).toBe(true);
  });
});
