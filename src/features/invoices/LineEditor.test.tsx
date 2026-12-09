import { useState } from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { LineEditor } from "./LineEditor";

afterEach(cleanup);
function open(pending = false) {
  const save = vi.fn();
  function Harness() {
    const [draft, setDraft] = useState({ description: "Manual treatment", quantity: 1, unit_price: 0, discount_pct: 0, vat_rate: 15, vat_inclusive: false });
    return <table><tbody><LineEditor draft={draft} setDraft={setDraft} onSave={() => save(draft)} onCancel={() => {}} pending={pending} /></tbody></table>;
  }
  render(<Harness />);
  return save;
}
describe("manual invoice line", () => {
  it("increments and decrements quantity without saving", () => {
    const save = open();
    fireEvent.click(screen.getByRole("button", { name: "Increase Quantity" }));
    expect(screen.getByLabelText("Quantity")).toHaveValue(2);
    fireEvent.click(screen.getByRole("button", { name: "Decrease Quantity" }));
    expect(screen.getByLabelText("Quantity")).toHaveValue(1);
    expect(save).not.toHaveBeenCalled();
  });
  it("retains decimal typing and submits the complete multi-digit values", () => {
    const save = open();
    const price = screen.getByLabelText("Unit price (ZAR)");
    fireEvent.change(price, { target: { value: "1234." } });
    fireEvent.change(price, { target: { value: "1234.56" } });
    fireEvent.change(screen.getByLabelText("Quantity"), { target: { value: "12" } });
    fireEvent.submit(screen.getByRole("form", { name: "Invoice line" }));
    expect(save).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ quantity: 12, unit_price: 1234.56 }));
  });
  it("does not submit again while saving", () => {
    const save = open(true);
    fireEvent.submit(screen.getByRole("form", { name: "Invoice line" }));
    expect(save).not.toHaveBeenCalled();
  });
});
