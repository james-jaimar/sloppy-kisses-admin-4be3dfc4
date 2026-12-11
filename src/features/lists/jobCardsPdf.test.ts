import { describe, expect, it } from "vitest";
import type { InstructionGroup, InstructionOption } from "@/features/grooming/instructions/queries";
import type { GroomJobRow } from "./queries";
import {
  OPTION_SEPARATOR,
  buildGroomingJobCards,
  createGroomingJobCardsDoc,
  printableChoiceTokens,
  type GroomingJobCardCatalog,
} from "./jobCardsPdf";

const tenantId = "00000000-0000-0000-0000-000000000001";

function group(code: string, kind: InstructionGroup["kind"] = "single", sortOrder = 10): InstructionGroup {
  return {
    id: `group-${code}`, tenant_id: tenantId, code, label: code.replace(/_/g, " "), kind,
    sort_order: sortOrder, active: true, is_medical: code === "medical", icon: null, colour: null,
  };
}

function option(groupCode: string, code: string, sortOrder = 10, noAction = false): InstructionOption {
  return {
    id: `option-${groupCode}-${code}`, group_id: `group-${groupCode}`, tenant_id: tenantId,
    code, label: code.replace(/_/g, " "), sort_order: sortOrder, active: true, is_alert: false,
    addon_code: null, no_action: noAction,
  };
}

const pets = [
  { id: "pet-1", name: "Bella", breed: "Cockapoo", sex: "female", sterilised_status: "yes" },
  { id: "pet-2", name: "Jonty", breed: "Schnauzer", sex: "male", sterilised_status: "no" },
];

function job(id = "booking-1", jobPets = pets): GroomJobRow {
  return {
    id, waiting_number: 4, customer_id: "customer-1", booking_number: "BK00999",
    start_at: "2026-12-11T06:00:00.000Z", end_at: null, groomer: "Station 2",
    customer_name: "Example Owner", customer_number: "SK00001", customer_mobile: null,
    pets: jobPets, package_name: "Dog Full Package", duration_minutes: 75, notes: null,
  };
}

function catalog(): GroomingJobCardCatalog {
  const groups = [group("shampoo", "multi"), group("head_face"), group("hand_strip", "bool", 90)];
  const options = [
    option("shampoo", "own"), option("shampoo", "regular", 20),
    option("head_face", "rounded"), option("head_face", "square", 20), option("head_face", "puppy", 30),
  ];
  return { groups, options, instructions: {}, defaults: {} };
}

describe("grooming job card preferences", () => {
  it("uses one saved visit brief for every dog on that booking", () => {
    const data = catalog();
    data.instructions["booking-1"] = {
      booking_id: "booking-1", tenant_id: tenantId, selections: { head_face: "rounded", shampoo: ["own"] },
      medical_flags: [], notes: null, told_office_to_call: "Call reception",
    };
    data.defaults["pet-1"] = { pet_id: "pet-1", tenant_id: tenantId, selections: { head_face: "square" }, medical_flags: [], notes: null };
    data.defaults["pet-2"] = { pet_id: "pet-2", tenant_id: tenantId, selections: { head_face: "puppy" }, medical_flags: [], notes: null };

    const cards = buildGroomingJobCards({ jobs: [job()], waitingNumbers: new Map(), catalog: data, dateLabel: "11 Dec 2026" });

    expect(cards).toHaveLength(2);
    expect(cards.map((card) => card.preferences?.selections.head_face)).toEqual(["rounded", "rounded"]);
    expect(cards.map((card) => card.preferences?.told_office_to_call)).toEqual(["Call reception", "Call reception"]);
  });

  it("falls back to each dog's own defaults when the visit has no brief", () => {
    const data = catalog();
    data.defaults["pet-1"] = { pet_id: "pet-1", tenant_id: tenantId, selections: { head_face: "square" }, medical_flags: [], notes: null };
    data.defaults["pet-2"] = { pet_id: "pet-2", tenant_id: tenantId, selections: { head_face: "puppy" }, medical_flags: [], notes: null };

    const cards = buildGroomingJobCards({ jobs: [job()], waitingNumbers: new Map(), catalog: data, dateLabel: "11 Dec 2026" });

    expect(cards.map((card) => card.preferences?.selections.head_face)).toEqual(["square", "puppy"]);
  });

  it("keeps every option visible, reverses only saved choices, and separates open choices with spaces", () => {
    const data = catalog();
    const shampoo = data.groups[0];
    const tokens = printableChoiceTokens(shampoo, data.options.filter((item) => item.group_id === shampoo.id), {
      booking_id: "booking-1", tenant_id: tenantId, selections: { shampoo: ["own"] }, medical_flags: [], notes: null, told_office_to_call: null,
    });

    expect(tokens).toEqual([
      { code: "own", label: "own", selected: true },
      { code: "regular", label: "regular", selected: false },
    ]);
    expect(OPTION_SEPARATOR).toBe("  ");
    expect(OPTION_SEPARATOR).not.toContain("/");
  });

  it("retains the persisted family waiting number on each dog's card", () => {
    const numbers = new Map([["booking-1:pet-1", 7], ["booking-1:pet-2", 7]]);
    const cards = buildGroomingJobCards({ jobs: [job()], waitingNumbers: numbers, catalog: catalog(), dateLabel: "11 Dec 2026" });
    expect(cards.map((card) => card.waitingNumber)).toEqual([7, 7]);
  });
});

describe("two-up A5 PDF", () => {
  it("prints two cards per landscape A4 page and leaves the odd final right card blank", async () => {
    const secondJob = { ...job("booking-2", [pets[0]]), id: "booking-2" };
    const cards = buildGroomingJobCards({ jobs: [job(), secondJob], waitingNumbers: new Map(), catalog: catalog(), dateLabel: "11 Dec 2026" });
    const doc = await createGroomingJobCardsDoc(cards, catalog());

    expect(cards).toHaveLength(3);
    expect(doc.getNumberOfPages()).toBe(2);
    expect(doc.internal.pageSize.getWidth()).toBeCloseTo(297, 0);
    expect(doc.internal.pageSize.getHeight()).toBeCloseTo(210, 0);
  });
});
