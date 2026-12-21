import { describe, expect, it } from "vitest";
import type { InstructionGroup, InstructionOption } from "@/features/grooming/instructions/queries";
import type { GroomJobRow, VanStopRow } from "./queries";
import {
  OPTION_SEPARATOR,
  buildGroomingJobCards,
  createGroomingJobCardsDoc,
  cutAndStackPages,
  fitFontSize,
  mobileGroomingCardJobs,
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
  it("prints consecutive cards down the left pile then continues down the right pile", () => {
    const pages = cutAndStackPages([1, 2, 3, 4, 5, 6]);
    expect(pages).toEqual([{ left: 1, right: 4 }, { left: 2, right: 5 }, { left: 3, right: 6 }]);
    expect([...pages.map(p => p.left), ...pages.map(p => p.right)]).toEqual([1, 2, 3, 4, 5, 6]);
  });

  it("keeps odd stacks ordered with the blank at the bottom of the right pile", () => {
    expect(cutAndStackPages([1, 2, 3, 4, 5])).toEqual([
      { left: 1, right: 4 }, { left: 2, right: 5 }, { left: 3, right: null },
    ]);
    expect(cutAndStackPages([1])).toEqual([{ left: 1, right: null }]);
    expect(cutAndStackPages([])).toEqual([{ left: null, right: null }]);
  });

  it("orders families by waiting number rather than time and keeps separate family appointments together", () => {
    const first = { ...job("first", [pets[0]]), waiting_number: 1, start_at: "2026-12-11T10:00:00Z" };
    const sibling = { ...job("sibling", [pets[1]]), waiting_number: 1, start_at: "2026-12-11T12:00:00Z" };
    const second = { ...job("second", [pets[0]]), customer_id: "customer-2", waiting_number: 2, start_at: "2026-12-11T06:00:00Z" };
    const unknown = { ...job("unknown", [pets[0]]), customer_id: null, waiting_number: null, start_at: "2026-12-11T05:00:00Z" };
    const jobs = [unknown, sibling, second, first];
    const cards = buildGroomingJobCards({ jobs, waitingNumbers: new Map(), catalog: catalog(), dateLabel: "12 Dec 2026" });
    expect(cards.map((card) => card.job.id)).toEqual(["first", "sibling", "second", "unknown"]);
    expect(cards.map((card) => card.waitingNumber)).toEqual([1, 1, 2, null]);
    expect(jobs.map((job) => job.id)).toEqual(["unknown", "sibling", "second", "first"]);
  });

  it("packs two single-dog families onto one sheet", async () => {
    const jobs = [
      { ...job("second", [pets[1]]), customer_id: "customer-2", waiting_number: 2 },
      { ...job("first", [pets[0]]), waiting_number: 1 },
    ];
    const cards = buildGroomingJobCards({ jobs, waitingNumbers: new Map(), catalog: catalog(), dateLabel: "12 Dec 2026" });
    expect(cards.map((card) => card.waitingNumber)).toEqual([1, 2]);
    expect((await createGroomingJobCardsDoc(cards, catalog())).getNumberOfPages()).toBe(1);
  });

  it("packs a three-dog family then a single dog across two sheets without a family page break", async () => {
    const thirdPet = { ...pets[0], id: "pet-3", name: "Max" };
    const jobs = [
      { ...job("second", [{ ...pets[0], id: "pet-4" }]), customer_id: "customer-2", waiting_number: 2 },
      { ...job("first", [...pets, thirdPet]), waiting_number: 1 },
    ];
    const cards = buildGroomingJobCards({ jobs, waitingNumbers: new Map(), catalog: catalog(), dateLabel: "12 Dec 2026" });
    expect(cards.map((card) => card.waitingNumber)).toEqual([1, 1, 1, 2]);
    expect(cards.map((card) => card.pet.id)).toEqual(["pet-1", "pet-2", "pet-3", "pet-4"]);
    expect((await createGroomingJobCardsDoc(cards, catalog())).getNumberOfPages()).toBe(2);
  });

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

describe("mobile grooming job cards", () => {
  function stop(id: string, customer: string, address: string, time: string, jobPets = [pets[0]]): VanStopRow {
    return {
      ...job(id, jobPets), customer_id: customer, service_address_id: address, resource_id: "van-1",
      booking_group_id: null, start_at: time, van: "Van 1", address: "Service address", access_notes: null,
    };
  }

  it("shares the route's family stop numbers and preserves separate visits to the same owner", () => {
    const stops = [
      stop("third", "owner-1", "address-2", "2026-12-18T10:00:00Z"),
      stop("sibling", "owner-1", "address-1", "2026-12-18T07:00:00Z", [pets[1]]),
      stop("second", "owner-2", "address-3", "2026-12-18T08:00:00Z"),
      stop("first", "owner-1", "address-1", "2026-12-18T06:00:00Z"),
    ];
    const jobs = mobileGroomingCardJobs(stops);
    const cards = buildGroomingJobCards({ jobs, waitingNumbers: new Map(), catalog: catalog(),
      dateLabel: "18 Dec 2026", preserveJobOrder: true });
    expect(cards.map(c => c.job.id)).toEqual(["first", "sibling", "second", "third"]);
    expect(cards.map(c => c.waitingNumber)).toEqual([1, 1, 2, 3]);
    expect(cards.every(c => c.job.groomer === "Van 1")).toBe(true);
    expect(cards[0].job.customer_number).toBe("SK00001");
    expect(cards[1].pet.sex).toBe("male");
  });

  it("uses the same saved brief and per-dog defaults as parlour cards", () => {
    const data = catalog();
    data.instructions.first = { booking_id: "first", tenant_id: tenantId, selections: { shampoo: ["own"] },
      medical_flags: [], notes: "Gentle handling", told_office_to_call: null };
    data.defaults["pet-2"] = { pet_id: "pet-2", tenant_id: tenantId,
      selections: { head_face: "square" }, medical_flags: [], notes: null };
    const jobs = mobileGroomingCardJobs([
      stop("first", "owner-1", "address-1", "2026-12-18T06:00:00Z"),
      stop("second", "owner-2", "address-2", "2026-12-18T08:00:00Z", [pets[1]]),
    ]);
    const cards = buildGroomingJobCards({ jobs, waitingNumbers: new Map(), catalog: data,
      dateLabel: "18 Dec 2026", preserveJobOrder: true });
    expect(cards[0].preferences?.notes).toBe("Gentle handling");
    expect(cards[1].preferences?.selections.head_face).toBe("square");
  });
});

describe("job card type size", () => {
  it("uses the largest size that still fits the space, and the minimum when nothing fits", () => {
    const heightAt = (fontSize: number) => fontSize * 10;
    expect(fitFontSize(heightAt, 83, 10, 5.5)).toBe(8.2);
    expect(fitFontSize(heightAt, 500, 10, 5.5)).toBe(10);
    expect(fitFontSize(heightAt, 20, 10, 5.5)).toBe(5.5);
  });

  it("prints a dog's picture without adding pages and tolerates dogs without one", async () => {
    const cards = buildGroomingJobCards({ jobs: [job()], waitingNumbers: new Map(), catalog: catalog(), dateLabel: "11 Dec 2026" });
    const pixel = "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAAMCAgICAgMCAgIDAwMDBAYEBAQEBAgGBgUGCQgKCgkICQkKDA8MCgsOCwkJDRENDg8QEBEQCgwSExIQEw8QEBD/yQALCAABAAEBAREA/8wABgAQEAX/2gAIAQEAAD8A0s8g/9k=";
    const doc = await createGroomingJobCardsDoc(cards, catalog(), { "pet-1": pixel });
    expect(doc.getNumberOfPages()).toBe(1);
  });
});
