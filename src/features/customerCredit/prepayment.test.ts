import { describe, expect, it } from "vitest";
import { creditEntryLabel, prepaymentError, todayInJohannesburg } from "./prepayment";

const ok = { amount: "2000", method: "eft", date: "2026-12-17", today: "2026-12-17", activeMethods: ["eft", "cash"] };

describe("payment in advance", () => {
  it("accepts a positive amount, an active method and a date up to today", () => {
    expect(prepaymentError(ok)).toBeNull();
    expect(prepaymentError({ ...ok, amount: "445.50", date: "2026-12-01" })).toBeNull();
  });
  it("needs an amount above zero", () => {
    expect(prepaymentError({ ...ok, amount: "" })).toBe("Enter the amount received");
    expect(prepaymentError({ ...ok, amount: "0" })).toBe("Enter the amount received");
    expect(prepaymentError({ ...ok, amount: "-50" })).toBe("Enter the amount received");
  });
  it("rejects fractions of a cent", () => {
    expect(prepaymentError({ ...ok, amount: "10.005" })).toBe("Use at most two decimal places");
  });
  it("needs a payment method that is switched on", () => {
    expect(prepaymentError({ ...ok, method: "payfast" })).toBe("Choose a payment method");
  });
  it("does not allow a future date", () => {
    expect(prepaymentError({ ...ok, date: "2026-12-18" })).toBe("The payment date cannot be in the future");
  });
  it("uses the Johannesburg calendar day", () => {
    expect(todayInJohannesburg(new Date("2026-12-17T22:30:00Z"))).toBe("2026-12-18");
  });
});

describe("credit history wording", () => {
  it("tells automatic use, manual use and returned credit apart", () => {
    expect(creditEntryLabel({ entry_type: "allocation", amount: -200, auto_applied: true })).toBe("Used on invoice automatically");
    expect(creditEntryLabel({ entry_type: "allocation", amount: -200, auto_applied: false })).toBe("Applied to invoice");
    expect(creditEntryLabel({ entry_type: "allocation", amount: 150, auto_applied: true })).toBe("Returned from invoice");
    expect(creditEntryLabel({ entry_type: "overpayment", amount: 300 })).toBe("Payment kept as credit");
  });
});
