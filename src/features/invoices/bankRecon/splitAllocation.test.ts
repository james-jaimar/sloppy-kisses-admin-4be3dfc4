import { describe, expect, it } from "vitest";
import { allocateOldestFirst, splitAllocationError, type SplitInvoice } from "./splitAllocation";

const invoices: SplitInvoice[] = [
  { id: "oct", invoice_number: "INV-66911", balance_due: 555 },
  { id: "nov", invoice_number: "INV-67922", balance_due: 555 },
  { id: "dec", invoice_number: "INV-70140", balance_due: 555 },
];

 describe("oldest-first bank allocations", () => {
  it("spreads R1,665 across three R555 invoices", () => {
    expect(allocateOldestFirst(invoices, 1665)).toEqual({ oct: 555, nov: 555, dec: 555 });
  });

  it("part-pays only the final invoice needed for R1,000", () => {
    expect(allocateOldestFirst(invoices, 1000)).toEqual({ oct: 555, nov: 445 });
  });

  it("requires allocations to equal the full R1,665 bank payment", () => {
    expect(splitAllocationError(invoices, [{ invoice_id: "oct", amount: 555 }], 1665)).toContain("1110.00 remains");
    expect(splitAllocationError(invoices, [
      { invoice_id: "oct", amount: 555 }, { invoice_id: "nov", amount: 555 }, { invoice_id: "dec", amount: 555 },
    ], 1665)).toBeNull();
  });

  it("rejects more than an invoice's R555 balance", () => {
    expect(splitAllocationError(invoices, [{ invoice_id: "oct", amount: 556 }], 556)).toContain("INV-66911");
  });

  it("rejects duplicate invoice allocations", () => {
    expect(splitAllocationError(invoices, [
      { invoice_id: "oct", amount: 300 }, { invoice_id: "oct", amount: 255 },
    ], 555)).toBe("An invoice can only be allocated once");
  });

  it("accepts a deposit whose rest was already settled, but caps a paid invoice at its total and needs a note otherwise", () => {
    const open = [{ id: "dec", invoice_number: "INV-70140", balance_due: 555 }];
    const paid = [{ id: "oct", invoice_number: "INV-66911", total: 555 }];
    expect(splitAllocationError(open, [{ invoice_id: "dec", amount: 555 }], 1665,
      [{ invoice_id: "oct", amount: 555 }, { note: "INV-67922 in Xero", amount: 555 }], paid)).toBeNull();
    expect(splitAllocationError(open, [{ invoice_id: "dec", amount: 555 }], 1665,
      [{ invoice_id: "oct", amount: 1110 }], paid)).toBe("Settled amount exceeds the total of INV-66911");
    expect(splitAllocationError(open, [{ invoice_id: "dec", amount: 555 }], 1110,
      [{ note: " ", amount: 555 }], paid)).toBe("Add a note for the other settled amount");
  });
});
