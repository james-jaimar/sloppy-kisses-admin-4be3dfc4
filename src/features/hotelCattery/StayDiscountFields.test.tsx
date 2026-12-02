import { useState } from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import { StayDiscountFields } from "./StayDiscountFields";
import { stayDiscountTotals, type StayDiscount } from "./stayDiscount";

afterEach(cleanup);

it("preserves the entered Rand credit and reason when switching and reopening saved controls", () => {
  let saved: { value: StayDiscount; reason: string } = { value: { mode: "amount", amount: 0, percentage: 0 }, reason: "" };
  function Form() {
    const [state, setState] = useState(saved);
    return <StayDiscountFields {...state} base={5600} longStayPct={0} onChange={(value, reason) => {
      saved = { value, reason };
      setState(saved);
    }} />;
  }
  const view = render(<Form />);
  fireEvent.change(screen.getByLabelText("Discount on stay"), { target: { value: "1846.16" } });
  fireEvent.change(screen.getByLabelText("Reason (shown on quote & invoice)"), { target: { value: "8 days @ R230.77" } });
  fireEvent.click(screen.getByRole("button", { name: "Discount in percentage" }));
  expect(saved.value.mode).toBe("percentage");
  expect(stayDiscountTotals(5600, saved.value).manual).toBe(1846.16);
  fireEvent.click(screen.getByRole("button", { name: "Discount in Rand" }));
  expect(saved.value.amount).toBe(1846.16);
  expect(saved.reason).toBe("8 days @ R230.77");
  view.unmount();
  render(<Form />);
  expect(Number((screen.getByLabelText("Discount on stay") as HTMLInputElement).value)).toBe(1846.16);
  expect(saved.value.mode).toBe("amount");
});

it("uses an edited percentage rather than the previous Rand value", () => {
  let actual: StayDiscount = { mode: "amount", amount: 1846.16, percentage: 0 };
  function Form() {
    const [value, setValue] = useState(actual);
    return <StayDiscountFields value={value} reason="Daycare credit" base={5600} longStayPct={0}
      onChange={next => { actual = next; setValue(next); }} />;
  }
  render(<Form />);
  fireEvent.click(screen.getByRole("button", { name: "Discount in percentage" }));
  fireEvent.change(screen.getByLabelText("Discount on stay"), { target: { value: "12.5" } });
  fireEvent.click(screen.getByRole("button", { name: "Discount in Rand" }));
  expect(actual.amount).toBe(700);
});