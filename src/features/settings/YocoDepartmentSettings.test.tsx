import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { YocoDepartmentSettings } from "./YocoDepartmentSettings";

it("switching off mobile keeps the other chosen department", () => {
  const onChange = vi.fn();
  render(<YocoDepartmentSettings disabled={false} settings={{ payment_link_departments: ["hotel", "grooming_mobile"] }} onChange={onChange} />);
  fireEvent.click(screen.getByRole("checkbox", { name: "Mobile grooming" }));
  expect(onChange).toHaveBeenCalledWith(["hotel"]);
});

it("unauthorised staff cannot change the department selection", () => {
  const onChange = vi.fn();
  render(<YocoDepartmentSettings disabled settings={{ payment_link_departments: ["hotel"] }} onChange={onChange} />);
  fireEvent.click(screen.getByRole("checkbox", { name: "Mobile grooming" }));
  expect(onChange).not.toHaveBeenCalled();
});