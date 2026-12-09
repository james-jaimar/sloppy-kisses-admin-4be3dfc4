import { describe, expect, it } from "vitest";
import { selectedYocoDepartments } from "./yocoDepartments";

describe("Yoco department settings", () => {
  it("preserves current all-department availability before a selection is saved", () => {
    expect(selectedYocoDepartments({})).toEqual(["grooming_inhouse", "grooming_mobile", "hotel", "daycare", "transport", "retail", "other"]);
  });
  it("retains only the selected departments", () => {
    expect(selectedYocoDepartments({ payment_link_departments: ["hotel", "grooming_mobile"] })).toEqual(["grooming_mobile", "hotel"]);
  });
  it("allows every department to be switched off", () => {
    expect(selectedYocoDepartments({ payment_link_departments: [] })).toEqual([]);
  });
});