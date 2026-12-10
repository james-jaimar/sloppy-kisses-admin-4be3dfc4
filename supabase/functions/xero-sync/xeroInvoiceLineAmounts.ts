type SavedLine = {
  quantity: number | string | null;
  line_total: number | string | null;
  vat_amount: number | string | null;
};

/** Saved line_total is after discounts and excludes VAT. Never discount it again. */
export function xeroInvoiceLineAmounts(line: SavedLine, amountType: string) {
  const net = Number(line.line_total ?? 0);
  const tax = Number(line.vat_amount ?? 0);
  const quantity = Number(line.quantity ?? 1);
  if (![net, tax, quantity].every(Number.isFinite)) {
    throw new Error("Invoice line contains an invalid amount or quantity");
  }
  const amount = Math.round((net + (amountType === "Inclusive" ? tax : 0)) * 100) / 100;
  if (quantity === 0 && (net !== 0 || tax !== 0)) {
    throw new Error("A non-zero invoice line must have a quantity");
  }
  const exportedQuantity = quantity === 0 ? 1 : quantity;
  return {
    Quantity: exportedQuantity,
    UnitAmount: Math.round((amount / exportedQuantity) * 10000) / 10000,
    // The authoritative amount prevents unit-price division rounding from changing totals.
    LineAmount: amount,
    ...(amountType === "NoTax" ? {} : { TaxAmount: tax }),
  };
}