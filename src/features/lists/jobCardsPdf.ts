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

/** Line pitch and reversed-pill geometry scale with the type so any size stays legible. */
const LINE_PITCH = 0.54;
const PILL_RISE = 0.37;
const PILL_HEIGHT = 0.51;
const PILL_PAD = 0.165;
const TITLE_HEIGHT = 4.6;
const SECTION_OVERHEAD = TITLE_HEIGHT + 1.3;
const HEADER_HEIGHT = 37;
const SHAMPOO_WIDTH = 42.5;
const MIN_NOTES_HEIGHT = 27;
const MAX_FONT_SIZE = 10;
const MIN_FONT_SIZE = 5.5;

/** Largest size, in 0.2pt steps from max, whose measured height fits; min when none does. */
export function fitFontSize(measure: (fontSize: number) => number, available: number, max: number, min: number): number {
  for (let tenths = Math.round(max * 10); tenths > Math.round(min * 10); tenths -= 2) {
    if (measure(tenths / 10) <= available) return tenths / 10;
  }
  return min;
}

function drawHeader(doc: JsPDF, card: GroomingJobCard | null, x: number, y: number, w: number) {
  const ownerW = 94;
  cell(doc, x, y, ownerW, 10, "OWNER'S NAME / SK NUMBER");
  cell(doc, x + ownerW, y, w - ownerW, 10, "DATE");
  doc.setFont("helvetica", "bold").setFontSize(7.3).setTextColor(15);
  fittedText(doc, card ? `${card.job.customer_name}${card.job.customer_number ? `  ${card.job.customer_number}` : ""}` : "", x + 1.2, y + 7.6, ownerW - 2.4, 10);
  doc.setFontSize(7.3);
  text(doc, card?.dateLabel ?? "", x + ownerW + 1.2, y + 7.6, w - ownerW - 2.4);

  const petW = 72;
  cell(doc, x, y + 10, petW, 14, "PET'S NAME");
  cell(doc, x + petW, y + 10, w - petW, 14, "BREED / M-F");
  doc.setFontSize(12);
  text(doc, card?.pet.name?.toUpperCase() ?? "", x + 1.2, y + 18.7, petW - 2.4);
  doc.setFont("helvetica", "normal").setFontSize(5.5);
  text(doc, card?.job.package_name ?? "", x + 1.2, y + 22, petW - 2.4);
  doc.setFont("helvetica", "bold");
  fittedText(doc, card?.pet.breed?.trim() ?? "", x + petW + 1.2, y + 18.7, w - petW - 3.6, 12);
  doc.setFontSize(6.6);
  text(doc, card ? sexLabel(card.pet) : "", x + petW + 1.2, y + 22.3, w - petW - 2.4);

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
  doc.setFont("helvetica", "bold").setTextColor(15);
  const call = card?.preferences?.told_office_to_call || String(card?.preferences?.selections?.told_office_to_call ?? "");
  fittedText(doc, call, x + dropW + 1.2, y + 32.4, callW - 2.4, 9);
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
  doc.setFont("helvetica", "bold").setFontSize(7).setTextColor(0);
  doc.text(title, x + 1.2, y + 3.4);
}

/** Helvetica widths scale with the type size, so each label is measured once at 10pt. */
const widthAtTenPoint = new Map<string, number>();
function labelWidth(doc: JsPDF, label: string, bold: boolean, fontSize: number): number {
  const key = `${bold ? "b" : "n"}|${label}`;
  let width = widthAtTenPoint.get(key);
  if (width === undefined) {
    doc.setFont("helvetica", bold ? "bold" : "normal").setFontSize(10);
    width = doc.getTextWidth(label);
    widthAtTenPoint.set(key, width);
  }
  return width * fontSize / 10;
}

/** Width a token occupies; `reversed` is the wider bold black pill used for saved choices. */
function tokenWidth(doc: JsPDF, label: string, reversed: boolean, fontSize: number): number {
  return labelWidth(doc, label, reversed, fontSize) + (reversed ? fontSize * PILL_PAD * 2 : 0);
}

function drawToken(
  doc: JsPDF,
  token: ChoiceToken,
  x: number,
  baseline: number,
  fontSize: number,
): number {
  const width = tokenWidth(doc, token.label, token.selected, fontSize);
  doc.setFont("helvetica", token.selected ? "bold" : "normal").setFontSize(fontSize);
  if (token.selected) {
    doc.setFillColor(0, 0, 0).roundedRect(x, baseline - fontSize * PILL_RISE, width, fontSize * PILL_HEIGHT, 0.45, 0.45, "F");
    doc.setTextColor(255).text(token.label, x + fontSize * PILL_PAD, baseline);
    doc.setTextColor(0);
    return width;
  }
  doc.setTextColor(0).text(token.label, x, baseline);
  return width;
}

/** Lays out one "Label: choice choice" group and returns its height; draw=false only measures. */
function layoutChoiceGroup(
  doc: JsPDF,
  group: InstructionGroup,
  options: InstructionOption[],
  preferences: BookingInstructions | null,
  x: number,
  baseline: number,
  width: number,
  fontSize: number,
  hideLabel: boolean,
  draw: boolean,
): number {
  const lineHeight = fontSize * LINE_PITCH;
  const right = x + width;
  let cursor = x;
  let lines = 1;
  if (!hideLabel) {
    const label = `${group.label}:`;
    if (draw) doc.setFont("helvetica", "bold").setFontSize(fontSize).setTextColor(0).text(label, cursor, baseline);
    cursor += labelWidth(doc, label, true, fontSize) + 1.1;
  }
  if (group.kind === "text" || group.kind === "number") {
    if (!draw) return lineHeight;
    const raw = preferences?.selections?.[group.code];
    const value = raw === null || raw === undefined ? "" : String(raw);
    if (value) {
      drawToken(doc, { code: value, label: value, selected: true }, cursor, baseline, fontSize);
    } else {
      doc.setDrawColor(100).setLineWidth(0.18).line(cursor, baseline + 0.6, Math.min(right, cursor + 26), baseline + 0.6);
    }
    return lineHeight;
  }
  const gapOpen = tokenWidth(doc, OPTION_SEPARATOR, false, fontSize);
  for (const token of printableChoiceTokens(group, options, preferences)) {
    const reversed = token.selected;
    const widthNeeded = tokenWidth(doc, token.label, reversed, fontSize);
    if (cursor > x && cursor + widthNeeded > right) {
      baseline += lineHeight;
      cursor = x;
      lines += 1;
    }
    if (draw) drawToken(doc, token, cursor, baseline, fontSize);
    cursor += widthNeeded + (reversed ? Math.max(1.2, gapOpen * 0.7) : gapOpen);
  }
  return lines * lineHeight;
}

function optionsFor(catalog: GroomingJobCardCatalog, groupId: string) {
  return catalog.options.filter((option) => option.group_id === groupId).sort((a, b) => a.sort_order - b.sort_order);
}

function layoutGroups(
  doc: JsPDF,
  card: GroomingJobCard | null,
  catalog: GroomingJobCardCatalog,
  codes: string[],
  x: number,
  baseline: number,
  w: number,
  fontSize: number,
  draw: boolean,
  hideLabels = false,
): number {
  let height = 0;
  for (const code of codes) {
    const group = catalog.groups.find((item) => item.code === code);
    if (!group) continue;
    height += layoutChoiceGroup(
      doc, group, optionsFor(catalog, group.id), card?.preferences ?? null,
      x, baseline + height, w, fontSize, hideLabels || code === "body", draw,
    );
  }
  return height;
}

interface CardLayout {
  fontSize: number;
  headH: number;
  bodyH: number;
  legsH: number;
  accessoriesH: number;
  medicalH: number;
}

/**
 * One type size and one set of section heights for the whole print run: the largest
 * type at which every dog's checklist, with its saved choices reversed, still fits.
 */
function cardLayout(doc: JsPDF, catalog: GroomingJobCardCatalog, cards: GroomingJobCard[], w: number, h: number): CardLayout {
  const inner = w - 2.4;
  const subjects: (GroomingJobCard | null)[] = [null, ...cards];
  const handlingLine = cards.some((card) => card.alerts?.alerts.length);
  const shampoo = catalog.groups.find((item) => item.code === "shampoo");
  const shampooOptions = shampoo ? optionsFor(catalog, shampoo.id) : [];
  const measure = (fontSize: number): CardLayout => {
    const pitch = fontSize * LINE_PITCH;
    const shampooFits = shampooOptions.every((option) => tokenWidth(doc, option.label, true, fontSize) <= SHAMPOO_WIDTH - 2.6);
    const lines = (codes: string[], width = inner, hideLabels = false) => Math.max(
      pitch,
      ...subjects.map((card) => layoutGroups(doc, card, catalog, codes, 0, 0, width, fontSize, false, hideLabels)),
    );
    const head = Math.max(lines(HEAD_GROUPS, inner - SHAMPOO_WIDTH), shampooOptions.length * pitch, shampooFits ? 0 : Infinity);
    return {
      fontSize,
      headH: SECTION_OVERHEAD + head,
      bodyH: SECTION_OVERHEAD + lines(BODY_GROUPS),
      legsH: SECTION_OVERHEAD + lines(LEG_GROUPS),
      accessoriesH: SECTION_OVERHEAD + lines(["accessories"], inner, true),
      medicalH: SECTION_OVERHEAD + lines(["medical"], inner, true) + (handlingLine ? pitch + 0.6 : 0),
    };
  };
  const total = (layout: CardLayout) => layout.headH + layout.bodyH + layout.legsH + layout.accessoriesH + layout.medicalH;
  const available = h - HEADER_HEIGHT - MIN_NOTES_HEIGHT;
  return measure(fitFontSize((fontSize) => total(measure(fontSize)), available, MAX_FONT_SIZE, MIN_FONT_SIZE));
}

function firstBaseline(y: number, fontSize: number) {
  return y + TITLE_HEIGHT + 0.5 + fontSize * PILL_RISE;
}

function drawShampoo(doc: JsPDF, card: GroomingJobCard | null, catalog: GroomingJobCardCatalog, x: number, y: number, w: number, h: number, fontSize: number) {
  section(doc, x, y, w, h, "SHAMPOO / CONDITIONER");
  const group = catalog.groups.find((item) => item.code === "shampoo");
  if (!group) return;
  const tokens = printableChoiceTokens(group, optionsFor(catalog, group.id), card?.preferences ?? null);
  const pitch = fontSize * LINE_PITCH;
  const step = Math.min(pitch * 1.5, Math.max(pitch, (h - SECTION_OVERHEAD) / Math.max(1, tokens.length)));
  let baseline = firstBaseline(y, fontSize);
  for (const token of tokens) {
    drawToken(doc, token, x + 1.3, baseline, fontSize);
    baseline += step;
  }
}

function drawMedical(doc: JsPDF, card: GroomingJobCard | null, catalog: GroomingJobCardCatalog, x: number, y: number, w: number, h: number, fontSize: number) {
  section(doc, x, y, w, h, "SPECIAL INSTRUCTIONS / MEDICAL CONDITIONS");
  layoutGroups(doc, card, catalog, ["medical"], x + 1.2, firstBaseline(y, fontSize), w - 2.4, fontSize, true, true);
  if (card?.alerts?.alerts.length) {
    const baseline = y + h - 0.9 - fontSize * (PILL_HEIGHT - PILL_RISE);
    doc.setFont("helvetica", "bold").setFontSize(fontSize).setTextColor(0);
    doc.text("Handling:", x + 1.2, baseline);
    let cursor = x + 1.2 + doc.getTextWidth("Handling:") + 1.2;
    for (const alert of card.alerts.alerts) {
      cursor += drawToken(doc, { code: alert, label: alert, selected: true }, cursor, baseline, fontSize) + 1.2;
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

const NOTE_LINE_RATIO = 0.46;
const NOTE_RULE_GAP = 5;

function drawNotes(
  doc: JsPDF, card: GroomingJobCard | null, catalog: GroomingJobCardCatalog,
  x: number, y: number, w: number, h: number, maxFontSize: number, photo: string | null,
) {
  section(doc, x, y, w, h, "FURTHER INSTRUCTIONS");
  // The dog's picture sits in the bottom right corner; text and writing lines stop short of it.
  let photoW = 0;
  if (photo) {
    const size = Math.min(h - 2.4, 32);
    const photoX = x + w - 1.2 - size;
    const photoY = y + h - 1.2 - size;
    try {
      doc.addImage(photo, "JPEG", photoX, photoY, size, size);
      doc.setDrawColor(35).setLineWidth(0.22).rect(photoX, photoY, size, size);
      photoW = size + 2;
    } catch {
      photoW = 0;
    }
  }
  const source = noteLines(card, catalog).join("\n");
  const contentX = x + 1.4;
  const contentW = w - 2.8 - photoW;
  const top = y + TITLE_HEIGHT + 0.5;
  const bottom = y + h - 2;
  const split = (fontSize: number) =>
    source ? doc.setFont("helvetica", "normal").setFontSize(fontSize).splitTextToSize(source, contentW) as string[] : [];
  const sizes: number[] = [];
  for (let size = maxFontSize; size > 4.3; size -= 0.6) sizes.push(size);
  sizes.push(4.3);
  let chosen: { lines: string[]; fontSize: number; lineHeight: number; rules: number } | null = null;
  for (const fontSize of sizes) {
    const lineHeight = fontSize * NOTE_LINE_RATIO;
    const lines = split(fontSize);
    const maxRules = Math.max(1, Math.floor((bottom - top) / NOTE_RULE_GAP));
    for (let rules = lines.length ? Math.min(maxRules, 2) : maxRules; rules >= 1; rules -= 1) {
      if (lines.length * lineHeight <= bottom - top - rules * NOTE_RULE_GAP + 0.5) {
        chosen = { lines, fontSize, lineHeight, rules };
        break;
      }
    }
    if (chosen) break;
  }
  if (!chosen) {
    const fontSize = 4.3;
    const lineHeight = fontSize * NOTE_LINE_RATIO;
    const lines = split(fontSize);
    const max = Math.max(1, Math.floor((bottom - top) / lineHeight));
    const clipped = lines.slice(0, max);
    if (lines.length > max) clipped[max - 1] = ellipsize(doc, `${clipped[max - 1]}  Continued in booking`, contentW);
    chosen = { lines: clipped, fontSize, lineHeight, rules: 0 };
  }
  doc.setFont("helvetica", "normal").setFontSize(chosen.fontSize).setTextColor(0);
  const textTop = top + chosen.fontSize * 0.27;
  chosen.lines.forEach((line, index) => doc.text(line, contentX, textTop + index * chosen!.lineHeight));
  doc.setDrawColor(115).setLineWidth(0.18);
  for (let index = 0; index < chosen.rules; index += 1) {
    const lineY = bottom - (chosen.rules - 1 - index) * NOTE_RULE_GAP;
    doc.line(contentX, lineY, contentX + contentW, lineY);
  }
}

function drawJobCard(
  doc: JsPDF, card: GroomingJobCard | null, catalog: GroomingJobCardCatalog, layout: CardLayout,
  x: number, y: number, w: number, h: number, photo: string | null,
) {
  const size = layout.fontSize;
  doc.setFillColor(255, 255, 255).rect(x, y, w, h, "F");
  drawHeader(doc, card, x, y, w);
  let top = y + HEADER_HEIGHT;
  drawShampoo(doc, card, catalog, x, top, SHAMPOO_WIDTH, layout.headH, size);
  section(doc, x + SHAMPOO_WIDTH, top, w - SHAMPOO_WIDTH, layout.headH, "HEAD");
  layoutGroups(doc, card, catalog, HEAD_GROUPS, x + SHAMPOO_WIDTH + 1.2, firstBaseline(top, size), w - SHAMPOO_WIDTH - 2.4, size, true);
  top += layout.headH;

  section(doc, x, top, w, layout.bodyH, "BODY");
  layoutGroups(doc, card, catalog, BODY_GROUPS, x + 1.2, firstBaseline(top, size), w - 2.4, size, true);
  top += layout.bodyH;

  section(doc, x, top, w, layout.legsH, "LEGS & TAIL");
  layoutGroups(doc, card, catalog, LEG_GROUPS, x + 1.2, firstBaseline(top, size), w - 2.4, size, true);
  top += layout.legsH;

  section(doc, x, top, w, layout.accessoriesH, "ACCESSORIES");
  layoutGroups(doc, card, catalog, ["accessories"], x + 1.2, firstBaseline(top, size), w - 2.4, size, true, true);
  top += layout.accessoriesH;

  drawMedical(doc, card, catalog, x, top, w, layout.medicalH, size);
  top += layout.medicalH;

  drawNotes(doc, card, catalog, x, top, w, y + h - top, size, photo);
}

/**
 * Build the complete landscape A4 document. The unused half of an odd last page is a blank card.
 * `photos` maps pet id to a JPEG data URL; dogs without one keep the full width for notes.
 */
export async function createGroomingJobCardsDoc(
  cards: GroomingJobCard[],
  catalog: GroomingJobCardCatalog,
  photos: Record<string, string> = {},
): Promise<JsPDF> {
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF({ unit: "mm", format: "a4", orientation: "landscape", compress: true });
  const pageWidth = doc.internal.pageSize.getWidth();
  const cardWidth = 142.5;
  const cardHeight = 202;
  const leftX = 3;
  const rightX = pageWidth - 3 - cardWidth;
  const layout = cardLayout(doc, catalog, cards, cardWidth, cardHeight);
  const pages = cutAndStackPages(cards);
  const pageCount = pages.length;
  const photoFor = (card: GroomingJobCard | null) => (card ? photos[card.pet.id] ?? null : null);
  for (let page = 0; page < pageCount; page += 1) {
    if (page > 0) doc.addPage("a4", "landscape");
    doc.setFillColor(255, 255, 255).rect(0, 0, pageWidth, 210, "F");
    doc.setDrawColor(145).setLineWidth(0.2).setLineDashPattern([1.2, 1.2], 0);
    doc.line(pageWidth / 2, 5, pageWidth / 2, 205);
    doc.setLineDashPattern([], 0);
    drawJobCard(doc, pages[page].left, catalog, layout, leftX, 4, cardWidth, cardHeight, photoFor(pages[page].left));
    drawJobCard(doc, pages[page].right, catalog, layout, rightX, 4, cardWidth, cardHeight, photoFor(pages[page].right));
    doc.setFont("helvetica", "normal").setFontSize(5).setTextColor(100);
    doc.text(`${page + 1} / ${pageCount}`, pageWidth / 2, 208, { align: "center" });
  }
  return doc;
}

export async function downloadGroomingJobCards(
  cards: GroomingJobCard[],
  catalog: GroomingJobCardCatalog,
  fileName: string,
  photos: Record<string, string> = {},
) {
  const doc = await createGroomingJobCardsDoc(cards, catalog, photos);
  doc.save(fileName);
}
