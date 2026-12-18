import { useEffect, useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase/client";
import {
  useHotelRateCards,
  useHotelSurcharges,
  useBookingHotelSurcharges,
  type HotelSpecies,
  type PetSizeBand,
  SIZE_BAND_ORDER,
} from "@/features/settings/hotelRateCardQueries";
import { Button } from "@/components/ui/button";
import { accommodationForPet, rescaleHotelExtras } from "@/features/hotelCattery/stayPetRules";
import { useHotelWorkflowSettings } from "@/features/hotelCattery/queries";
import { stayDiscountTotals, type StayDiscount } from "@/features/hotelCattery/stayDiscount";
import { StayDiscountFields } from "@/features/hotelCattery/StayDiscountFields";
import { HotelShopItems } from "@/features/hotelCattery/HotelShopItems";
import { hotelShopTotal, type HotelShopItem } from "@/features/hotelCattery/quoteAdditions";

export interface SurchargeSelection {
  quantity_basis?: "catalog" | "total";
  surcharge_id: string;
  quantity: number;
}

function nightsBetween(startAt: string | null, endAt: string | null): number {
  if (!startAt || !endAt) return 0;
  const s = new Date(startAt);
  const e = new Date(endAt);
  const diff = Math.round((e.getTime() - s.getTime()) / 86400000);
  return Math.max(1, diff);
}

function inPeak(startAt: string, endAt: string, peakStart: string | null, peakEnd: string | null): boolean {
  if (!peakStart || !peakEnd) return false;
  const s = new Date(startAt);
  const e = new Date(endAt);
  for (let d = new Date(s); d < e; d.setDate(d.getDate() + 1)) {
    const md = `${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    if (md >= peakStart && md <= peakEnd) return true;
  }
  return false;
}

const fmtZar = (n: number) =>
  new Intl.NumberFormat("en-ZA", { style: "currency", currency: "ZAR", minimumFractionDigits: 2 }).format(n);

export function HotelExtrasPanel({
  tenantId,
  bookingId,
  species,
  accommodationType,
  onAccommodationChange,
  startAt,
  endAt,
  petCount,
  petIds,
  selectedPets,
  selection,
  onSelectionChange,
  petAccommodations,
  onPetAccommodationChange,
  discountPct = 0,
  discountMode = "percentage",
  discountAmount = 0,
  discountReason = "",
  onDiscountChange,
  separateRooms = false,
  onSeparateRoomsChange,
  stayPlay,
  transportRows = [],
  shopItems = [],
  onShopItemsChange,
}: {
  tenantId: string;
  bookingId: string | null;
  species: HotelSpecies;
  accommodationType: string;
  onAccommodationChange: (v: string) => void;
  startAt: string | null;
  endAt: string | null;
  petCount: number;
  petIds?: string[];
  selectedPets?: { id: string; name: string; size: PetSizeBand | null; species: string | null }[];
  selection: SurchargeSelection[];
  onSelectionChange: (rows: SurchargeSelection[]) => void;
  /** petId -> accommodation type, so dogs of different sizes get their own area & rate. */
  petAccommodations?: Record<string, string>;
  onPetAccommodationChange?: (petId: string, accommodation: string) => void;
  discountPct?: number;
  discountMode?: StayDiscount["mode"];
  discountAmount?: number;
  discountReason?: string;
  onDiscountChange?: (discount: StayDiscount, reason: string) => void;
  /** Pets of the same species each get their own room at the full nightly rate. */
  separateRooms?: boolean;
  onSeparateRoomsChange?: (v: boolean) => void;
  /** When set, the Stay & Play check-out button controls the late checkout charge. */
  stayPlay?: boolean;
  transportRows?: { label: string; total: number }[];
  shopItems?: HotelShopItem[];
  onShopItemsChange?: (items: HotelShopItem[]) => void;
}) {
  const ratesQ = useHotelRateCards(tenantId, { activeOnly: true });
  const surchargesQ = useHotelSurcharges(tenantId, { activeOnly: true });
  const wfQ = useHotelWorkflowSettings(tenantId);
  const existingQ = useBookingHotelSurcharges(bookingId);
  const petSizesQ = useQuery({
    queryKey: ["hotel_extras_pet_sizes", petIds?.join(",") ?? ""],
    enabled: !!petIds && petIds.length > 0,
    queryFn: async () => {
      if (!petIds?.length) return [];
      const { data, error } = await supabase.from("pets").select("id, name, size, species").in("id", petIds);
      if (error) throw error;
      return (data ?? []) as { id: string; name: string; size: PetSizeBand | null; species: string }[];
    },
  });

  // On first load in edit mode, seed selection from existing rows.
  useEffect(() => {
    if (!bookingId) return;
    if (!existingQ.data) return;
    if (selection.length > 0) return;
    onSelectionChange(
      existingQ.data.map((r) => ({ surcharge_id: r.surcharge_id, quantity: Number(r.quantity), quantity_basis: r.quantity_basis ?? "catalog" })),
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bookingId, existingQ.data]);

  const pets = selectedPets ?? petSizesQ.data ?? [];
  const selectorSpecies = pets.length > 0 ? pets[0].species : species;
  const species_rates = (ratesQ.data ?? []).filter((r) => r.species === selectorSpecies);
  // Default each pet to the first rate card of its own species, so a cat on a
  // "Hotel — dog" booking never defaults into a dog area.
  function petAcc(p: { id: string; species: string | null; size?: PetSizeBand | null }) {
    return accommodationForPet(p, ratesQ.data ?? [], petAccommodations?.[p.id] || accommodationType);
  }
  const selectedAccommodation = pets.length === 1 ? petAcc(pets[0]) : accommodationType;
  const activeRate = species_rates.find((r) => r.accommodation_type === selectedAccommodation) ?? null;

  function changeAccommodation(value: string) {
    onAccommodationChange(value);
    // An explicit default change replaces stale selections for this species only.
    // Other species retain their own accommodation on mixed stays.
    for (const pet of pets) {
      if (pet.species !== selectorSpecies) continue;
      const accommodation = accommodationForPet(pet, ratesQ.data ?? [], value);
      if (accommodation) onPetAccommodationChange?.(pet.id, accommodation);
    }
  }
  useEffect(() => {
    if (!onPetAccommodationChange || !ratesQ.data) return;
    for (const p of pets) {
      const acc = petAcc(p);
      if (acc && petAccommodations?.[p.id] !== acc) onPetAccommodationChange(p.id, acc);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pets, ratesQ.data, accommodationType, petAccommodations]);
  function bandIndex(b: PetSizeBand | null | undefined) {
    return b ? SIZE_BAND_ORDER.indexOf(b) : -1;
  }
  function rateAllowsPet(r: { min_size_band: PetSizeBand | null; max_size_band: PetSizeBand | null }, size: PetSizeBand | null) {
    if (!r.min_size_band && !r.max_size_band) return true;
    if (!size) return false; // pet size unknown but rate is restricted
    const idx = bandIndex(size);
    const lo = r.min_size_band ? bandIndex(r.min_size_band) : 0;
    const hi = r.max_size_band ? bandIndex(r.max_size_band) : SIZE_BAND_ORDER.length - 1;
    return idx >= lo && idx <= hi;
  }
  function rateBlockReason(r: { min_size_band: PetSizeBand | null; max_size_band: PetSizeBand | null; display_name: string }) {
    if (pets.length === 0) return null;
    const bad = pets.filter((p) => p.species === selectorSpecies && !rateAllowsPet(r, p.size));
    if (bad.length === 0) return null;
    const names = bad.map((p) => `${p.name}${p.size ? ` (${p.size})` : " (no size set)"}`).join(", ");
    return `Not available for: ${names}`;
  }

  const nights = nightsBetween(startAt, endAt);
  const peak = activeRate && startAt && endAt && Number(activeRate.peak_uplift_pct) > 0
    ? inPeak(startAt, endAt, wfQ.data?.peak_start_month_day ?? null, wfQ.data?.peak_end_month_day ?? null)
    : false;

  const preview = useMemo(() => {
    if (nights === 0) return null;

    // One stay line per area the pets are actually in.
    const groups = new Map<string, string[]>();
    if (pets.length > 0) {
      for (const p of pets) {
        const acc = petAcc(p);
        const key = `${p.species}|${acc}|${separateRooms ? p.id : ""}`;
        groups.set(key, [...(groups.get(key) ?? []), p.name]);
      }
    } else {
      groups.set(`${species}|${accommodationType}|`, Array.from({ length: Math.max(1, petCount) }, () => "Pet"));
    }

    const stayRows: { label: string; total: number }[] = [];
    let stayTotal = 0;
    for (const [key, names] of groups) {
      const [petSpecies, acc] = key.split("|");
      const rate = (ratesQ.data ?? []).find((r) => r.species === petSpecies && r.accommodation_type === acc);
      if (!rate) return null;
      const ratePeak = startAt && endAt && inPeak(startAt, endAt, wfQ.data?.peak_start_month_day ?? null, wfQ.data?.peak_end_month_day ?? null);
      const uplift = ratePeak && Number(rate.peak_uplift_pct) > 0 ? Number(rate.peak_uplift_pct) / 100 : 0;
      const nightly = Math.round(Number(rate.nightly_rate_zar) * (1 + uplift) * 100) / 100;
      const total = Math.round(nightly * nights * 100) / 100;
      stayRows.push({
        label: `${rate.display_name} (${names[0]}) · ${nights} night${nights === 1 ? "" : "s"} @ ${fmtZar(nightly)}${uplift ? ` (peak +${uplift * 100}%)` : ""}`,
        total,
      });
      stayTotal += total;
      const extras = names.length - 1;
      if (extras > 0 && Number(rate.extra_pet_rate_zar) > 0) {
        const extraTotal = Math.round(Number(rate.extra_pet_rate_zar) * extras * nights * 100) / 100;
        stayRows.push({
          label: `Extra pet${extras > 1 ? "s" : ""} in ${rate.display_name} · ${extras} × ${nights} night${nights === 1 ? "" : "s"}`,
          total: extraTotal,
        });
        stayTotal += extraTotal;
      }
    }

    const surchargeRows = selection
      .map((s) => {
        const cat = (surchargesQ.data ?? []).find((x) => x.id === s.surcharge_id);
        if (!cat) return null;
        const qty = s.quantity * (cat.per_night && s.quantity_basis !== "total" ? nights : 1);
        const total = Math.round(qty * Number(cat.price_zar) * 100) / 100;
        return { name: cat.name, qty, unit: Number(cat.price_zar), total, per_night: cat.per_night };
      })
      .filter(Boolean) as { name: string; qty: number; unit: number; total: number; per_night: boolean }[];

    const surchargeTotal = surchargeRows.reduce((sum, r) => sum + r.total, 0);
    const lsMin = wfQ.data?.long_stay_min_nights ?? null;
    const lsPct = lsMin && nights >= lsMin ? Number(wfQ.data?.long_stay_discount_pct ?? 0) : 0;
    const discounts = stayDiscountTotals(stayTotal, { mode: discountMode, percentage: discountPct, amount: discountAmount }, lsPct);
    const discountTotal = discounts.total;
    const grand = stayTotal + surchargeTotal - discountTotal + transportRows.reduce((sum, row) => sum + row.total, 0) + hotelShopTotal(shopItems);
    return { nights, stayRows, stayTotal, surchargeRows, surchargeTotal, grand, peak, lsPct, lsMin, discounts, discountTotal };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeRate, ratesQ.data, nights, peak, petCount, pets, petAccommodations, accommodationType, selection, surchargesQ.data, wfQ.data, discountPct, discountMode, discountAmount, separateRooms, transportRows, shopItems]);

  const defaultQty = Math.max(1, pets.length || petCount || 1);

  const counts = { pets: pets.length, dogs: pets.filter(p => p.species === "dog").length };
  const prevPetCountRef = useRef(counts);
  const [scaledNote, setScaledNote] = useState<string | null>(null);
  useEffect(() => {
    if (!surchargesQ.data || (!selectedPets && petSizesQ.isLoading)) return;
    const prev = prevPetCountRef.current;
    prevPetCountRef.current = counts;
    if (prev.pets === counts.pets && prev.dogs === counts.dogs || !selection.length) return;
    const updated = rescaleHotelExtras(selection, surchargesQ.data, prev, counts);
    const changes = selection.flatMap(row => {
      const next = updated.find(r => r.surcharge_id === row.surcharge_id);
      if (next?.quantity === row.quantity) return [];
      const name = surchargesQ.data.find(r => r.id === row.surcharge_id)?.name ?? "Extra";
      return [`${name}: ${row.quantity} → ${next?.quantity ?? 0}`];
    });
    if (!changes.length) return;
    const accepted = window.confirm(`Pets changed: ${prev.dogs} → ${counts.dogs} dogs, ${prev.pets} → ${counts.pets} pets.\n\nUpdate extras?\n${changes.join("\n")}\n\nOK: apply quantities. Cancel: keep existing totals.`);
    // A cat-only stay can never retain a dog walk charge.
    const rows = accepted ? updated : selection.filter(row => {
      const code = surchargesQ.data.find(r => r.id === row.surcharge_id)?.code ?? "";
      return counts.dogs > 0 || !(/walk/i.test(code) || code === "late_checkout");
    });
    onSelectionChange(rows);
    setScaledNote(accepted ? `Updated extras: ${changes.join(", ")}.` : "Existing quantities kept. Dog-only walks removed if no dogs remain.");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [counts.pets, counts.dogs, surchargesQ.data, petSizesQ.isLoading]);

  // Stay & Play is driven only by the check-out window button: one per dog.
  const lateCheckout = (surchargesQ.data ?? []).find(s => s.code === "late_checkout");
  useEffect(() => {
    if (stayPlay === undefined || !lateCheckout || existingQ.isLoading) return;
    const current = selection.find(s => s.surcharge_id === lateCheckout.id);
    const want = stayPlay && counts.dogs > 0 ? counts.dogs : 0;
    if (want === 0 && current) onSelectionChange(selection.filter(s => s.surcharge_id !== lateCheckout.id));
    else if (want > 0 && !current) onSelectionChange([...selection, { surcharge_id: lateCheckout.id, quantity: want, quantity_basis: "catalog" }]);
    else if (want > 0 && current && current.quantity !== want) onSelectionChange(selection.map(s => s.surcharge_id === lateCheckout.id ? { ...s, quantity: want } : s));
  }, [stayPlay, lateCheckout?.id, counts.dogs, selection, existingQ.isLoading]);

  function toggleSurcharge(id: string) {
    const exists = selection.find((s) => s.surcharge_id === id);
    if (exists) onSelectionChange(selection.filter((s) => s.surcharge_id !== id));
    else onSelectionChange([...selection, { surcharge_id: id, quantity: (/walk/i.test((surchargesQ.data ?? []).find(s => s.id === id)?.code ?? "") || (surchargesQ.data ?? []).find(s => s.id === id)?.code === "late_checkout") ? counts.dogs : defaultQty, quantity_basis: /walk/i.test((surchargesQ.data ?? []).find(s => s.id === id)?.code ?? "") ? "total" : "catalog" }]);
  }

  function setQty(id: string, qty: number) {
    onSelectionChange(selection.map((s) => (s.surcharge_id === id ? { ...s, quantity: Math.max(1, Math.round(qty) || 1) } : s)));
  }

  return (
    <div className="rounded-xl border border-border bg-white p-4">
      <div className="mb-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        Room, rate & add-ons
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label htmlFor="hotel-accommodation-rate" className="mb-1 block text-xs font-medium">Accommodation (rate card)</label>
          {pets.length > 1 && (
            <div className="mb-1 text-[11px] text-muted-foreground">Apply to all {selectorSpecies === "cat" ? "cats" : selectorSpecies === "other" ? "birds / other pets" : "dogs"} — adjust individual pets below.</div>
          )}
          <select
            id="hotel-accommodation-rate"
            className="h-10 w-full rounded-lg border border-border bg-white px-3 text-sm"
            value={selectedAccommodation}
            onChange={(e) => changeAccommodation(e.target.value)}
          >
            <option value="">— Select accommodation —</option>
            {species_rates.map((r) => {
              const blocked = rateBlockReason(r);
              return (
                <option key={r.id} value={r.accommodation_type} disabled={!!blocked}>
                  {r.display_name} · {fmtZar(Number(r.nightly_rate_zar))}/night
                  {blocked ? ` — ${blocked}` : ""}
                </option>
              );
            })}
          </select>
          {activeRate && rateBlockReason(activeRate) && (
            <div className="mt-1 text-[11px] font-medium text-sk-coral-dark">
              ⚠ {rateBlockReason(activeRate)}. This area is size-restricted.
            </div>
          )}
          {species_rates.length === 0 && (
            <div className="mt-1 text-[11px] text-sk-orange">
              No rate cards configured for {selectorSpecies === "cat" ? "cats" : selectorSpecies === "other" ? "birds / other pets" : "dogs"}. Set them up in Settings → Hotel & Cattery rates.
            </div>
          )}
        </div>
        <div className="rounded-lg border border-dashed border-border bg-sk-surface-muted p-3 text-xs">
          {activeRate ? (
            <>
              <div className="font-medium">{activeRate.display_name}</div>
              <div className="text-muted-foreground">
                {fmtZar(Number(activeRate.nightly_rate_zar))}/night · Peak uplift {Number(activeRate.peak_uplift_pct)}% · Extra pet {fmtZar(Number(activeRate.extra_pet_rate_zar))}/night
              </div>
              {peak && (
                <div className="mt-1 rounded bg-sk-orange-soft px-2 py-0.5 text-[10px] font-semibold text-sk-orange">
                  Peak season applies
                </div>
              )}
            </>
          ) : (
            <span className="text-muted-foreground">Pick an accommodation to price this stay.</span>
          )}
        </div>
      </div>

      {pets.length > 1 && onPetAccommodationChange && (
        <div className="mt-4">
          <div className="mb-2 text-xs font-medium">Accommodation per pet</div>
          <div className="space-y-2">
            {pets.map((p) => (
              <div key={p.id} className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] sm:items-center">
                <div className="text-sm">
                  {p.name}
                  <span className="ml-1.5 text-xs text-muted-foreground">{p.size ?? "no size"}</span>
                </div>
                <select
                  className="h-10 w-full rounded-lg border border-border bg-white px-3 text-sm"
                  value={petAcc(p)} aria-label={`Accommodation for ${p.name}`}
                  onChange={(e) => onPetAccommodationChange(p.id, e.target.value)}
                >
                  <option value="">— Select accommodation —</option>
                  {(ratesQ.data ?? []).filter(r => r.species === p.species).map((r) => (
                    <option key={r.id} value={r.accommodation_type} disabled={!rateAllowsPet(r, p.size)}>
                      {r.display_name} · {fmtZar(Number(r.nightly_rate_zar))}/night
                      {rateAllowsPet(r, p.size) ? "" : " — size mismatch"}
                    </option>
                  ))}
                </select>
              </div>
            ))}
          </div>
          <p className="mt-1 text-[11px] text-muted-foreground">
            Two pets in the same area use that area&apos;s extra-pet rate; pets in different areas are each priced at their own nightly rate.
          </p>
          {onSeparateRoomsChange && (
            <label className="mt-2 flex items-start gap-2 rounded-lg border border-border bg-muted/30 p-2 text-sm">
              <input type="checkbox" className="mt-0.5" checked={separateRooms} onChange={(e) => onSeparateRoomsChange(e.target.checked)} />
              <span><span className="font-medium">Separate rooms</span> — each pet gets its own room at the full nightly rate (no extra-pet rate).</span>
            </label>
          )}
        </div>
      )}

      {scaledNote && (
        <div className="mt-4 rounded-lg border border-sk-orange/40 bg-sk-orange-soft px-3 py-2 text-xs font-medium text-sk-orange">
          {scaledNote}
        </div>
      )}

      <div className="mt-4">
        <div className="mb-2 text-xs font-medium">Surcharges</div>
        {(surchargesQ.data ?? []).length === 0 ? (
          <div className="text-[11px] text-muted-foreground">No surcharges configured.</div>
        ) : (
          <div className="space-y-2">
            {(surchargesQ.data ?? []).filter((s) => !(stayPlay !== undefined && s.code === "late_checkout")).map((s) => {
              const sel = selection.find((x) => x.surcharge_id === s.id);
              return (
                <div key={s.id} className="flex items-center gap-3 rounded-lg border border-border bg-white px-3 py-2 text-sm">
                  <label className="flex flex-1 items-center gap-2">
                    <input type="checkbox" className="h-4 w-4" checked={!!sel} disabled={(/walk/i.test(s.code) || s.code === "late_checkout") && counts.dogs === 0} onChange={() => toggleSurcharge(s.id)} />
                    <span className="font-medium">{s.name}</span>
                    <span className="text-xs text-muted-foreground">
                      {fmtZar(Number(s.price_zar))} {/walk/i.test(s.code) ? "/ walk" : s.per_night ? "/ night" : "/ stay"}
                    </span>
                  </label>
                  {sel && (
                    <div className="flex items-center gap-1" title={sel.quantity_basis === "total" ? "Total walks during this stay (dogs only)" : s.per_night ? "How many per day (all pets)" : "Number of pets / times"}>
                      <Button variant="outline" size="icon" aria-label={`Fewer ${s.name}`} type="button" onClick={() => setQty(s.id, sel.quantity - 1)} className="h-8 w-8 rounded-md border border-border text-sm hover:bg-muted">−</Button>
                      <span className="w-8 text-center text-sm tabular-nums">{Math.round(sel.quantity)}</span>
                      <Button variant="outline" size="icon" aria-label={`More ${s.name}`} type="button" onClick={() => setQty(s.id, sel.quantity + 1)} className="h-8 w-8 rounded-md border border-border text-sm hover:bg-muted">+</Button>
                      {s.per_night && sel.quantity_basis !== "total" && (
                        <span className="ml-1 text-xs text-muted-foreground">
                          per day{preview ? ` = ${Math.round(sel.quantity) * preview.nights} total` : ""}
                        </span>
                      )}
                      {sel.quantity_basis === "total" && <span className="ml-1 text-xs text-muted-foreground">total over stay</span>}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {onDiscountChange && (
        <div className="mt-4 space-y-2">
          <StayDiscountFields value={{ mode: discountMode, percentage: discountPct, amount: discountAmount }}
            reason={discountReason} base={preview?.stayTotal ?? 0} longStayPct={preview?.lsPct ?? 0} onChange={onDiscountChange} />
          {preview && preview.lsPct > 0 && (
            <div className="sm:col-span-2 text-[11px] font-medium text-sk-coral-dark">
              Long-stay discount applies automatically: {preview.lsPct}% off for {preview.lsMin}+ nights.
            </div>
          )}
        </div>
      )}

      {onShopItemsChange && <div className="mt-4"><HotelShopItems tenantId={tenantId} items={shopItems} onChange={onShopItemsChange} /></div>}

      {preview && (
        <div className="mt-4 rounded-lg border border-border bg-sk-surface-muted p-3 text-sm">
          <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Price preview</div>
          <div className="space-y-1">
            {preview.stayRows.map((r, i) => (
              <Row key={`stay${i}`} label={r.label} value={fmtZar(r.total)} />
            ))}
            {preview.surchargeRows.map((r, i) => (
              <Row key={i} label={`${r.name}${r.per_night ? ` · ${preview.nights} night` : ""}`} value={fmtZar(r.total)} />
            ))}
            {transportRows.map(row => <Row key={row.label} label={row.label} value={fmtZar(row.total)} />)}
            {shopItems.map(item => <Row key={item.product_id} label={`${item.description} · ${item.quantity}`} value={fmtZar(Math.round(item.quantity * item.unit_price * 100) / 100)} />)}
            {preview.discounts.automatic > 0 && <Row label={`Long-stay discount · ${preview.lsPct}%`} value={`−${fmtZar(preview.discounts.automatic)}`} />}
            {preview.discounts.manual > 0 && <Row label={`Stay discount${discountMode === "percentage" ? ` · ${Number(discountPct.toFixed(6))}%` : ""}${discountReason ? ` — ${discountReason}` : ""}`} value={`−${fmtZar(preview.discounts.manual)}`} />}
            <div className="mt-2 flex items-center justify-between border-t border-border pt-2 text-sm font-semibold">
              <span>Total (excl. VAT changes)</span>
              <span>{fmtZar(preview.grand)}</span>
            </div>
          </div>
          <div className="mt-2 text-[11px] text-muted-foreground">
            An invoice is issued only after staff confirmation. Changes to an issued invoice require review and a credit note.
          </div>
        </div>
      )}
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-3">
      <span className="min-w-0 flex-1 break-words text-muted-foreground">{label}</span>
      <span className="shrink-0 whitespace-nowrap font-medium">{value}</span>
    </div>
  );
}