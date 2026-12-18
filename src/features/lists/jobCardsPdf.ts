import type { jsPDF as JsPDF } from "jspdf";
import type { GroomJobRow, PetAlerts, VanStopRow } from "./queries";
import { groupGroomDayJobs } from "@/features/grooming/dayNumbers";
import { familyStopRows } from "@/features/mobileVans/familyStops";
import type {
  BookingInstructions,
  InstructionGroup,
  InstructionOption,
  PetGroomingDefaults,
  Selections,
} from "@/features/grooming/instructions/queries";

export const OPTION_SEPARATOR = "  ";

export interface GroomingJobCardCatalog {
  groups: InstructionGroup[];
  options: InstructionOption[];
  instructions: Record<string, BookingInstructions>;
  defaults: Record<string, PetGroomingDefaults>;
}

export interface GroomingJobCard {
  key: string;
  job: GroomJobRow;
  pet: GroomJobRow["pets"][number];
  waitingNumber: number | null;
  dateLabel: string;
  preferences: BookingInstructions | null;
  alerts: PetAlerts | null;
}

interface ChoiceToken {
  code: string;
  label: string;
  selected: boolean;
}

const HEAD_GROUPS = ["head_face", "teeth", "eyes", "eyebrows", "fringe", "moustache", "beard", "ears", "top_knot"];
const BODY_GROUPS = ["body", "blade", "aircon_strip", "hand_strip"];
const LEG_GROUPS = ["legs", "skirt", "hygiene_cut", "anal_glands", "tail", "feet", "nails"];
const PLACED_GROUPS = new Set([
  "shampoo", ...HEAD_GROUPS, ...BODY_GROUPS, ...LEG_GROUPS,
  "accessories", "medical", "special_instructions", "other_notes", "told_office_to_call",
]);

function hasPreferences(row: Partial<BookingInstructions> | Partial<PetGroomingDefaults> | null | undefined) {
  if (!row) return false;
  const selections = row.selections ?? {};
  return Object.values(selections).some((value) =>
    Array.isArray(value) ? value.length > 0 : value !== null && value !== undefined && value !== "" && value !== false,
  ) || Boolean(row.medical_flags?.length) || Boolean(row.notes?.trim()) || Boolean((row as Partial<BookingInstructions>).told_office_to_call?.trim());
}

function bookingPreferences(
  job: GroomJobRow,
  petId: string,
  catalog: GroomingJobCardCatalog,
): BookingInstructions | null {
  const visit = catalog.instructions[job.id];
  if (hasPreferences(visit)) return visit;
  const defaults = catalog.defaults[petId];
  if (!hasPreferences(defaults)) return null;
  return {
    booking_id: job.id,
    tenant_id: defaults.tenant_id,
    selections: defaults.selections ?? {},
    medical_flags: defaults.medical_flags ?? [],
    notes: defaults.notes ?? null,
    told_office_to_call: null,
    style_id: defaults.style_id ?? null,
    reference_photo_path: defaults.reference_photo_path ?? null,
  };
}

/** Adapt one van's appointments to the shared cards without changing route order. */
export function mobileGroomingCardJobs(stops: VanStopRow[]): GroomJobRow[] {
  return familyStopRows(stops).map(({ appointment: stop, stopNumber }) => ({
    ...stop,
    waiting_number: stopNumber,
    groomer: stop.van,
  }));
}

/** Left pile first, then right pile: cutting the page stack retains card order. */
export function cutAndStackPages<T>(cards: T[]): { left: T | null; right: T | null }[] {
  const pageCount = Math.max(1, Math.ceil(cards.length / 2));
  return Array.from({ length: pageCount }, (_, page) => ({
    left: cards[page] ?? null,
    right: cards[pageCount + page] ?? null,
  }));
}

/** Families follow persisted waiting numbers; mobile callers retain route order. */
export function buildGroomingJobCards(opts: {
  jobs: GroomJobRow[];
  waitingNumbers: Map<string, number>;
  catalog: GroomingJobCardCatalog;
  alerts?: Record<string, PetAlerts>;
  dateLabel: string;
  preserveJobOrder?: boolean;
}): GroomingJobCard[] {
  const numberFor = (job: GroomJobRow, petId: string) =>
    opts.waitingNumbers.get(`${job.id}:${petId}`) ?? job.waiting_number ?? null;
  const families = groupGroomDayJobs(opts.jobs.map((job) => ({ ...job, station: job.groomer })));
  const familyNumber = (family: GroomJobRow[]) => Math.min(
    ...family.flatMap((job) => job.pets.map((pet) => numberFor(job, pet.id) ?? Infinity)),
  );
  families.sort((a, b) => {
    const left = familyNumber(a);
    const right = familyNumber(b);
    return left === right ? 0 : left < right ? -1 : 1;
  });
  return (opts.preserveJobOrder ? opts.jobs : families.flat()).flatMap((job) => job.pets.map((pet) => ({
    key: `${job.id}:${pet.id}`,
    job,
    pet,
    waitingNumber: numberFor(job, pet.id),
    dateLabel: opts.dateLabel,
    preferences: bookingPreferences(job, pet.id, opts.catalog),
    alerts: opts.alerts?.[pet.id] ?? null,
  })));
}

function selectedCodes(group: InstructionGroup, preferences: BookingInstructions | null): string[] {
  if (!preferences) return [];
  const selections = (preferences.selections ?? {}) as Selections;
  const raw = group.code === "medical"
    ? [...(Array.isArray(selections.medical) ? selections.medical : selections.medical ? [selections.medical] : []), ...(preferences.medical_flags ?? [])]
    : selections[group.code];
  if (raw === null || raw === undefined || raw === "" || raw === false) return [];
  if (group.kind === "bool") {
    if (raw === true || raw === "true") return ["__yes__"];
    return Array.isArray(raw) ? raw.map(String) : [String(raw)];
  }
  return (Array.isArray(raw) ? raw : [raw]).map(String);
}

/** Every active option is printed; selected options are marked for reversed black/white rendering. */
export function printableChoiceTokens(
  group: InstructionGroup,
  options: InstructionOption[],
  preferences: BookingInstructions | null,
): ChoiceToken[] {
  const selected = new Set(selectedCodes(group, preferences));
  if (group.kind === "bool" && selected.has("__yes__")) {
    const actionable = options.filter((option) => !option.no_action);
    actionable.forEach((option) => selected.add(option.code));
    if (!options.length) selected.add("yes");
  }
  const tokens: ChoiceToken[] = options.map((option) => ({
    code: option.code,
    label: option.label,
    selected: selected.has(option.code),
  }));
  if (!options.length && group.kind === "bool") tokens.push({ code: "yes", label: "Yes", selected: selected.has("yes") });
  const known = new Set(tokens.map((token) => token.code));
  for (const code of selected) {
    if (code === "__yes__" || known.has(code)) continue;
    tokens.push({ code, label: code.replace(/_/g, " "), selected: true });
  }
  return tokens;
}

function ellipsize(doc: JsPDF, value: string, width: number): string {
  const text = value.trim();
  if (doc.getTextWidth(text) <= width) return text;
  let out = text;
  while (out.length > 1 && doc.getTextWidth(`${out}…`) > width) out = out.slice(0, -1);
  return `${out}…`;
}

function text(doc: JsPDF, value: string, x: number, y: number, width: number) {
  doc.text(ellipsize(doc, value, Math.max(1, width)), x, y);
}

function fittedText(doc: JsPDF, value: string, x: number, y: number, width: number, fontSize: number) {
  doc.setFontSize(fontSize);
  const measuredWidth = doc.getTextWidth(value);
  if (measuredWidth > width) doc.setFontSize(fontSize * width / measuredWidth);
  doc.text(value, x, y);
}

function cell(doc: JsPDF, x: number, y: number, w: number, h: number, label: string) {
  doc.setDrawColor(35).setLineWidth(0.22).rect(x, y, w, h);
  doc.setFont("helvetica", "bold").setFontSize(5.2).setTextColor(35);
  doc.text(label, x + 1.2, y + 2.6);
}

function formatTime(iso: string | null) {
  if (!iso) return "—";
  return new Date(iso).toLocaleTimeString("en-ZA", { hour: "2-digit", minute: "2-digit", hour12: false });
}

function sexLabel(pet: GroomJobRow["pets"][number]) {
  const sex = pet.sex === "male" ? "M" : pet.sex === "female" ? "F" : "—";
  if (pet.sterilised_status === "yes" && sex !== "—") return `${sex} · sterilised`;
  return sex;
}

function drawHeader(doc: JsPDF, card: GroomingJobCard | null, x: number, y: number, w: number) {
  const ownerW = 94;
  cell(doc, x, y, ownerW, 10, "OWNER'S NAME / SK NUMBER");
  cell(doc, x + ownerW, y, w - ownerW, 10, "DATE");
  doc.setFont("helvetica", "bold").setFontSize(7.3).setTextColor(15);
  fittedText(doc, card ? `${card.job.customer_name}${card.job.customer_number ? `  ${card.job.customer_number}` : ""}` : "", x + 1.2, y + 7.6, ownerW - 2.4, 10);
  doc.setFontSize(7.3);
  text(doc, card?.dateLabel ?? "", x + ownerW + 1.2, y + 7.6, w - ownerW - 2.4);

  const petW = 84;
  cell(doc, x, y + 10, petW, 14, "PET'S NAME");
  cell(doc, x + petW, y + 10, w - petW, 14, "BREED / M-F");
  doc.setFontSize(12);
  text(doc, card?.pet.name?.toUpperCase() ?? "", x + 1.2, y + 18.7, petW - 2.4);
  doc.setFont("helvetica", "normal").setFontSize(5.5);
  text(doc, card?.job.package_name ?? "", x + 1.2, y + 22, petW - 2.4);
  doc.setFont("helvetica", "bold").setFontSize(7);
  text(doc, card?.pet.breed ?? "", x + petW + 1.2, y + 18.2, w - petW - 2.4);
  doc.setFontSize(6.2);
  text(doc, card ? sexLabel(card.pet) : "", x + petW + 1.2, y + 22, w - petW - 2.4);

  const dropW = 29;
  const callW = 68;
  cell(doc, x, y + 24, dropW, 13, "DROP-OFF TIME");
  cell(doc, x + dropW, y + 24, callW, 13, "TOLD OFFICE TO CALL");
  cell(doc, x + dropW + callW, y + 24, w - dropW - callW, 13, "DIARY / STATION");
  if (card) {
    doc.setFillColor(0, 0, 0).rect(x + 3, y + 28.6, dropW - 6, 7, "F");
    doc.setFont("helvetica", "bold").setFontSize(10.5).setTextColor(255);
    doc.text(formatTime(card.job.start_at), x + dropW / 2, y + 33.4, { align: "center" });
  }
  doc.setFont("helvetica", "bold").setFontSize(6.5).setTextColor(15);
  const call = card?.preferences?.told_office_to_call || String(card?.preferences?.selections?.told_office_to_call ?? "");
  text(doc, call, x + dropW + 1.2, y + 31.5, callW - 2.4);
  const stationX = x + dropW + callW;
  const stationW = w - dropW - callW;
  const numberW = 12;
  const numberX = x + w - numberW - 1.2;
  fittedText(doc, card?.job.groomer ?? "", stationX + 1.2, y + 31.8, stationW - numberW - 4, 9.5);
  doc.setFont("helvetica", "normal").setFontSize(5.4);
  text(doc, card?.job.duration_minutes ? `${card.job.duration_minutes} min` : "", stationX + 1.2, y + 35, stationW - numberW - 4);
  if (card) {
    doc.setFillColor(0, 0, 0).rect(numberX, y + 27.5, numberW, 8.5, "F");
    doc.setFont("helvetica", "bold").setFontSize(16).setTextColor(255);
    const number = card.waitingNumber == null ? "—" : String(card.waitingNumber);
    const numberWidth = doc.getTextWidth(number);
    if (numberWidth > numberW - 2) doc.setFontSize(16 * (numberW - 2) / numberWidth);
    doc.text(number, numberX + numberW / 2, y + 33.6, { align: "center" });
    doc.setTextColor(15);
  }
}

function section(doc: JsPDF, x: number, y: number, w: number, h: number, title: string) {
  doc.setDrawColor(35).setLineWidth(0.22).rect(x, y, w, h);
  doc.setFont("helvetica", "bold").setFontSize(6.4).setTextColor(20);
  doc.text(title, x + 1.2, y + 3.1);
}

function drawToken(
  doc: JsPDF,
  token: ChoiceToken,
  x: number,
  baseline: number,
  fontSize: number,
): number {
  doc.setFont("helvetica", token.selected ? "bold" : "normal").setFontSize(fontSize);
  const labelWidth = doc.getTextWidth(token.label);
  if (token.selected) {
    const width = labelWidth + 1.8;
    doc.setFillColor(15, 15, 15).roundedRect(x, baseline - 2.45, width, 3.35, 0.45, 0.45, "F");
    doc.setTextColor(255).text(token.label, x + 0.9, baseline);
    doc.setTextColor(35);
    return width;
  }
  doc.setTextColor(45).text(token.label, x, baseline);
  return labelWidth;
}

function drawChoiceGroup(
  doc: JsPDF,
  group: InstructionGroup,
  options: InstructionOption[],
  preferences: BookingInstructions | null,
  x: number,
  baseline: number,
  width: number,
  fontSize = 5.5,
  hideLabel = false,
): number {
  const lineHeight = 3.45;
  const right = x + width;
  let cursor = x;
  let lines = 1;
  doc.setFont("helvetica", "bold").setFontSize(fontSize).setTextColor(20);
  if (!hideLabel) {
    const label = `${group.label}:`;
    doc.text(label, cursor, baseline);
    cursor += doc.getTextWidth(label) + 1.1;
  }
  if (group.kind === "text" || group.kind === "number") {
    const raw = preferences?.selections?.[group.code];
    const value = raw === null || raw === undefined ? "" : String(raw);
    if (value) {
      cursor += drawToken(doc, { code: value, label: value, selected: true }, cursor, baseline, fontSize) + 1;
    } else {
      doc.setDrawColor(100).setLineWidth(0.18).line(cursor, baseline + 0.6, Math.min(right, cursor + 22), baseline + 0.6);
    }
    return lineHeight;
  }
  const tokens = printableChoiceTokens(group, options, preferences);
  for (const token of tokens) {
    doc.setFont("helvetica", token.selected ? "bold" : "normal").setFontSize(fontSize);
    const tokenWidth = doc.getTextWidth(token.label) + (token.selected ? 1.8 : 0);
    const gap = token.selected ? 1.2 : doc.getTextWidth(OPTION_SEPARATOR);
    if (cursor > x && cursor + tokenWidth > right) {
      baseline += lineHeight;
      cursor = x;
      lines += 1;
    }
    cursor += drawToken(doc, token, cursor, baseline, fontSize) + gap;
  }
  return lines * lineHeight;
}

function optionsFor(catalog: GroomingJobCardCatalog, groupId: string) {
  return catalog.options.filter((option) => option.group_id === groupId).sort((a, b) => a.sort_order - b.sort_order);
}

function drawShampoo(doc: JsPDF, card: GroomingJobCard | null, catalog: GroomingJobCardCatalog, x: number, y: number, w: number, h: number) {
  section(doc, x, y, w, h, "SHAMPOO / CONDITIONER");
  const group = catalog.groups.find((item) => item.code === "shampoo");
  if (!group) return;
  let baseline = y + 7.4;
  for (const token of printableChoiceTokens(group, optionsFor(catalog, group.id), card?.preferences ?? null)) {
    drawToken(doc, token, x + 1.3, baseline, 6.3);
    baseline += 4.15;
  }
}

function drawGroups(
  doc: JsPDF,
  card: GroomingJobCard | null,
  catalog: GroomingJobCardCatalog,
  codes: string[],
  x: number,
  y: number,
  w: number,
  fontSize = 5.5,
) {
  let baseline = y;
  for (const code of codes) {
    const group = catalog.groups.find((item) => item.code === code);
    if (!group) continue;
    baseline += drawChoiceGroup(
      doc, group, optionsFor(catalog, group.id), card?.preferences ?? null,
      x, baseline, w, fontSize, code === "body",
    );
  }
}

function drawAccessories(doc: JsPDF, card: GroomingJobCard | null, catalog: GroomingJobCardCatalog, x: number, y: number, w: number, h: number) {
  section(doc, x, y, w, h, "ACCESSORIES");
  const group = catalog.groups.find((item) => item.code === "accessories");
  if (group) drawChoiceGroup(doc, group, optionsFor(catalog, group.id), card?.preferences ?? null, x + 1.2, y + 7.2, w - 2.4, 6.2, true);
}

function drawMedical(doc: JsPDF, card: GroomingJobCard | null, catalog: GroomingJobCardCatalog, x: number, y: number, w: number, h: number) {
  section(doc, x, y, w, h, "SPECIAL INSTRUCTIONS / MEDICAL CONDITIONS");
  const group = catalog.groups.find((item) => item.code === "medical");
  if (group) drawChoiceGroup(doc, group, optionsFor(catalog, group.id), card?.preferences ?? null, x + 1.2, y + 7, w - 2.4, 5.9, true);
  if (card?.alerts?.alerts.length) {
    const baseline = y + h - 1.8;
    doc.setFont("helvetica", "bold").setFontSize(5.6).setTextColor(20);
    doc.text("Handling:", x + 1.2, baseline);
    let cursor = x + 1.2 + doc.getTextWidth("Handling:") + 1.2;
    for (const alert of card.alerts.alerts) {
      cursor += drawToken(doc, { code: alert, label: alert, selected: true }, cursor, baseline, 5.6) + 1.2;
    }
  }
}

function selectionText(group: InstructionGroup, options: InstructionOption[], preferences: BookingInstructions | null) {
  if (group.kind === "text" || group.kind === "number") return String(preferences?.selections?.[group.code] ?? "").trim();
  return printableChoiceTokens(group, options, preferences).filter((token) => token.selected).map((token) => token.label).join("  ");
}

function noteLines(card: GroomingJobCard | null, catalog: GroomingJobCardCatalog): string[] {
  if (!card) return [];
  const preferences = card.preferences;
  const notes: string[] = [];
  for (const code of ["special_instructions", "other_notes"]) {
    const group = catalog.groups.find((item) => item.code === code);
    const value = group ? selectionText(group, optionsFor(catalog, group.id), preferences) : "";
    if (value) notes.push(`${group?.label ?? code}: ${value}`);
  }
  if (preferences?.notes?.trim()) notes.push(preferences.notes.trim());
  if (card.job.notes?.trim()) notes.push(`Visit: ${card.job.notes.trim()}`);
  if (card.alerts?.medical?.trim()) notes.push(`Medical notes: ${card.alerts.medical.trim()}`);
  for (const group of catalog.groups.filter((item) => !PLACED_GROUPS.has(item.code))) {
    const value = selectionText(group, optionsFor(catalog, group.id), preferences);
    if (value) notes.push(`${group.label}: ${value}`);
  }
  return notes;
}

function drawNotes(doc: JsPDF, card: GroomingJobCard | null, catalog: GroomingJobCardCatalog, x: number, y: number, w: number, h: number) {
  section(doc, x, y, w, h, "FURTHER INSTRUCTIONS");
  const source = noteLines(card, catalog).join("\n");
  const contentX = x + 1.4;
  const contentW = w - 2.8;
  const top = y + 6.2;
  const bottom = y + h - 2;
  let chosen: { lines: string[]; fontSize: number; lineHeight: number; rules: number } | null = null;
  for (const fontSize of [5.3, 4.8, 4.3]) {
    const lineHeight = fontSize * 0.48;
    const lines = source ? doc.setFont("helvetica", "normal").setFontSize(fontSize).splitTextToSize(source, contentW) as string[] : [];
    for (const rules of [3, 2, 1]) {
      const rulesHeight = rules * 4;
      if (lines.length * lineHeight <= bottom - top - rulesHeight + 0.5) {
        chosen = { lines, fontSize, lineHeight, rules };
        break;
      }
    }
    if (chosen) break;
  }
  if (!chosen) {
    const fontSize = 4.3;
    const lineHeight = fontSize * 0.48;
    const lines = doc.setFont("helvetica", "normal").setFontSize(fontSize).splitTextToSize(source, contentW) as string[];
    const max = Math.max(1, Math.floor((bottom - top) / lineHeight));
    const clipped = lines.slice(0, max);
    if (lines.length > max) clipped[max - 1] = ellipsize(doc, `${clipped[max - 1]}  Continued in booking`, contentW);
    chosen = { lines: clipped, fontSize, lineHeight, rules: 0 };
  }
  doc.setFont("helvetica", "normal").setFontSize(chosen.fontSize).setTextColor(25);
  chosen.lines.forEach((line, index) => doc.text(line, contentX, top + index * chosen!.lineHeight));
  doc.setDrawColor(115).setLineWidth(0.18);
  for (let index = 0; index < chosen.rules; index += 1) {
    const lineY = bottom - (chosen.rules - 1 - index) * 4;
    doc.line(contentX, lineY, x + w - 1.4, lineY);
  }
}

function drawJobCard(doc: JsPDF, card: GroomingJobCard | null, catalog: GroomingJobCardCatalog, x: number, y: number, w: number, h: number) {
  doc.setFillColor(255, 255, 255).rect(x, y, w, h, "F");
  drawHeader(doc, card, x, y, w);
  const shampooW = 42.5;
  drawShampoo(doc, card, catalog, x, y + 37, shampooW, 48);
  section(doc, x + shampooW, y + 37, w - shampooW, 48, "HEAD");
  drawGroups(doc, card, catalog, HEAD_GROUPS, x + shampooW + 1.2, y + 44, w - shampooW - 2.4, 6.1);

  section(doc, x, y + 85, w, 25, "BODY");
  drawGroups(doc, card, catalog, BODY_GROUPS, x + 1.2, y + 92, w - 2.4, 6.1);

  section(doc, x, y + 110, w, 31, "LEGS & TAIL");
  drawGroups(doc, card, catalog, LEG_GROUPS, x + 1.2, y + 117, w - 2.4, 5.9);

  drawAccessories(doc, card, catalog, x, y + 141, w, 12);
  drawMedical(doc, card, catalog, x, y + 153, w, 22);
  drawNotes(doc, card, catalog, x, y + 175, w, h - 175);
}

/** Build the complete landscape A4 document. The unused half of an odd last page is a blank card. */
export async function createGroomingJobCardsDoc(cards: GroomingJobCard[], catalog: GroomingJobCardCatalog): Promise<JsPDF> {
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF({ unit: "mm", format: "a4", orientation: "landscape", compress: true });
  const pageWidth = doc.internal.pageSize.getWidth();
  const cardWidth = 142.5;
  const cardHeight = 202;
  const leftX = 3;
  const rightX = pageWidth - 3 - cardWidth;
  const pages = cutAndStackPages(cards);
  const pageCount = pages.length;
  for (let page = 0; page < pageCount; page += 1) {
    if (page > 0) doc.addPage("a4", "landscape");
    doc.setFillColor(255, 255, 255).rect(0, 0, pageWidth, 210, "F");
    doc.setDrawColor(145).setLineWidth(0.2).setLineDashPattern([1.2, 1.2], 0);
    doc.line(pageWidth / 2, 5, pageWidth / 2, 205);
    doc.setLineDashPattern([], 0);
    drawJobCard(doc, pages[page].left, catalog, leftX, 4, cardWidth, cardHeight);
    drawJobCard(doc, pages[page].right, catalog, rightX, 4, cardWidth, cardHeight);
    doc.setFont("helvetica", "normal").setFontSize(5).setTextColor(100);
    doc.text(`${page + 1} / ${pageCount}`, pageWidth / 2, 208, { align: "center" });
  }
  return doc;
}

export async function downloadGroomingJobCards(cards: GroomingJobCard[], catalog: GroomingJobCardCatalog, fileName: string) {
  const doc = await createGroomingJobCardsDoc(cards, catalog);
  doc.save(fileName);
}
