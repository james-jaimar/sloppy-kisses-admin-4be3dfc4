// Data for the printable daily lists. Deliberately self-contained: the sheets
// need a flat, print-friendly shape (alerts, notes, addresses inline) rather
// than the interactive board view models.
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase/client";
import { bookingAddress } from "@/lib/address/format";
import { fetchGroomingWaitingNumbers } from "@/features/grooming/waitingNumbers";
import type {
  BookingInstructions,
  InstructionGroup,
  InstructionOption,
  PetGroomingDefaults,
} from "@/features/grooming/instructions/queries";

export function isoDay(d: Date): string {
  const c = new Date(d);
  c.setMinutes(c.getMinutes() - c.getTimezoneOffset());
  return c.toISOString().slice(0, 10);
}

export function dayBounds(day: Date): { startIso: string; endIso: string } {
  const s = new Date(day); s.setHours(0, 0, 0, 0);
  const e = new Date(s); e.setDate(e.getDate() + 1);
  return { startIso: s.toISOString(), endIso: e.toISOString() };
}

export function fmtTime(iso: string | null | undefined): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleTimeString("en-ZA", { hour: "2-digit", minute: "2-digit", hour12: false });
}

export interface PetAlerts {
  pet_id: string;
  name: string;
  breed: string | null;
  size: string | null;
  alerts: string[];
  medical: string | null;
}

function alertsFor(p: any): string[] {
  const out: string[] = [];
  if (p.aggression_flag || p.behaviour_aggressive_history) out.push("Bite risk");
  if (p.special_handling_flag) out.push("Special handling");
  if (p.is_power_breed) out.push("Power breed");
  if (p.behaviour_nervous || p.nervous) out.push("Nervous");
  if (p.behaviour_jumps || p.jumper) out.push("Jumper");
  if (p.behaviour_barker || p.barker) out.push("Barker");
  return out;
}

/** Alert/medical flags for a set of pets, keyed by pet id. */
export function usePetAlerts(tenantId: string | null | undefined, petIds: string[]) {
  const key = [...new Set(petIds)].sort().join(",");
  return useQuery({
    queryKey: ["lists_pet_alerts", tenantId, key],
    enabled: Boolean(tenantId) && key.length > 0,
    queryFn: async (): Promise<Record<string, PetAlerts>> => {
      const { data, error } = await supabase
        .from("pets")
        .select(
          "id, name, breed, size, size_override, aggression_flag, special_handling_flag, is_power_breed, medical_notes, behaviour_notes, behaviour_nervous, behaviour_jumps, behaviour_barker, behaviour_aggressive_history, nervous, jumper, barker",
        )
        .eq("tenant_id", tenantId as string)
        .in("id", key.split(","));
      if (error) throw error;
      const map: Record<string, PetAlerts> = {};
      for (const p of data ?? []) {
        map[(p as any).id] = {
          pet_id: (p as any).id,
          name: (p as any).name ?? "Pet",
          breed: (p as any).breed ?? null,
          size: (p as any).size_override ?? (p as any).size ?? null,
          alerts: alertsFor(p),
          medical: (p as any).medical_notes ?? null,
        };
      }
      return map;
    },
  });
}

// -------------------- Daycare --------------------

export interface DaycareNoteRow {
  pet_id: string;
  body: string;
  office_flag: boolean;
}

export function useDayNotes(tenantId: string | null | undefined, day: Date) {
  const dateIso = isoDay(day);
  return useQuery({
    queryKey: ["lists_day_notes", tenantId, dateIso],
    enabled: Boolean(tenantId),
    queryFn: async (): Promise<DaycareNoteRow[]> => {
      const { data, error } = await supabase
        .from("daycare_day_notes")
        .select("pet_id, body, office_flag")
        .eq("tenant_id", tenantId as string)
        .eq("note_date", dateIso);
      if (error) throw error;
      return (data ?? []) as DaycareNoteRow[];
    },
  });
}

// -------------------- Grooming (in-house) --------------------

export interface GroomJobRow {
  id: string;
  waiting_number: number | null;
  customer_id: string | null;
  booking_number: string;
  start_at: string | null;
  end_at: string | null;
  groomer: string;
  customer_name: string;
  customer_number: string | null;
  customer_mobile: string | null;
  pets: { id: string; name: string | null; breed: string | null; sex: string | null; sterilised_status: string | null }[];
  package_name: string | null;
  duration_minutes: number | null;
  notes: string | null;
}

export function useGroomingSheet(tenantId: string | null | undefined, day: Date) {
  const { startIso, endIso } = dayBounds(day);
  return useQuery({
    queryKey: ["lists_grooming", tenantId, startIso],
    enabled: Boolean(tenantId),
    queryFn: async (): Promise<GroomJobRow[]> => {
      const { data, error } = await supabase
        .from("bookings")
        .select(`
          id, customer_id, booking_number, start_at, end_at, status,
          resource:resources(name),
          customer:customers(full_name, mobile, customer_number),
          booking_pets(pet:pets(id, name, breed, sex, sterilised_status)),
          details:grooming_booking_details(duration_minutes, grooming_notes, groomer_name, package:grooming_packages(name))
        `)
        .eq("tenant_id", tenantId as string)
        .eq("service_type", "grooming_inhouse")
        .gte("start_at", startIso)
        .lt("start_at", endIso)
        .order("start_at", { ascending: true });
      if (error) throw error;
      const numbers = await fetchGroomingWaitingNumbers(tenantId as string, day);
      return (data ?? [])
        .filter((b: any) => b.status !== "cancelled" && b.status !== "no_show")
        .map((b: any) => {
          const d = Array.isArray(b.details) ? b.details[0] : b.details;
          return {
            id: b.id,
            waiting_number: numbers.get(b.id) ?? null,
            customer_id: b.customer_id ?? null,
            booking_number: b.booking_number,
            start_at: b.start_at,
            end_at: b.end_at,
            groomer: b.resource?.name ?? d?.groomer_name ?? "Unassigned",
            customer_name: b.customer?.full_name ?? "—",
            customer_number: b.customer?.customer_number ?? null,
            customer_mobile: b.customer?.mobile ?? null,
            pets: (b.booking_pets ?? []).map((bp: any) => bp.pet).filter(Boolean),
            package_name: d?.package?.name ?? null,
            duration_minutes: d?.duration_minutes ?? null,
            notes: d?.grooming_notes ?? null,
          };
        });
    },
  });
}

/** Full catalogue plus visit instructions and per-pet fallbacks for the two-up job cards. */
export function useGroomingJobCardData(tenantId: string | null | undefined, jobs: GroomJobRow[]) {
  const bookingIds = [...new Set(jobs.map((job) => job.id))].sort();
  const petIds = [...new Set(jobs.flatMap((job) => job.pets.map((pet) => pet.id)))].sort();
  const bookingKey = bookingIds.join(",");
  const petKey = petIds.join(",");
  return useQuery({
    queryKey: ["lists_grooming_job_cards", tenantId, bookingKey, petKey],
    enabled: Boolean(tenantId) && bookingIds.length > 0 && petIds.length > 0,
    staleTime: 30_000,
    queryFn: async () => {
      const [groupsRes, optionsRes, instructionsRes, defaultsRes] = await Promise.all([
        supabase.from("grooming_instruction_groups" as any).select("*").eq("tenant_id", tenantId as string).eq("active", true).order("sort_order"),
        supabase.from("grooming_instruction_options" as any).select("*").eq("tenant_id", tenantId as string).eq("active", true).order("sort_order"),
        supabase.from("grooming_booking_instructions" as any).select("*").eq("tenant_id", tenantId as string).in("booking_id", bookingIds),
        supabase.from("pet_grooming_defaults" as any).select("*").eq("tenant_id", tenantId as string).in("pet_id", petIds),
      ]);
      if (groupsRes.error) throw groupsRes.error;
      if (optionsRes.error) throw optionsRes.error;
      if (instructionsRes.error) throw instructionsRes.error;
      if (defaultsRes.error) throw defaultsRes.error;
      const instructions: Record<string, BookingInstructions> = {};
      for (const row of (instructionsRes.data ?? []) as unknown as BookingInstructions[]) instructions[row.booking_id] = row;
      const defaults: Record<string, PetGroomingDefaults> = {};
      for (const row of (defaultsRes.data ?? []) as unknown as PetGroomingDefaults[]) defaults[row.pet_id] = row;
      return {
        groups: (groupsRes.data ?? []) as unknown as InstructionGroup[],
        options: (optionsRes.data ?? []) as unknown as InstructionOption[],
        instructions,
        defaults,
      };
    },
  });
}

/** Detailed grooming briefs per booking, flattened to printable "Group: choice" lines. */
export function useGroomingBriefs(tenantId: string | null | undefined, bookingIds: string[]) {
  const key = [...bookingIds].sort().join(",");
  return useQuery({
    queryKey: ["lists_grooming_briefs", tenantId, key],
    enabled: Boolean(tenantId) && bookingIds.length > 0,
    queryFn: async (): Promise<Record<string, string[]>> => {
      const [instRes, groupsRes, optsRes] = await Promise.all([
        supabase
          .from("grooming_booking_instructions" as any)
          .select("booking_id, selections, notes")
          .eq("tenant_id", tenantId as string)
          .in("booking_id", bookingIds),
        supabase.from("grooming_instruction_groups" as any).select("id, code, label, kind").eq("tenant_id", tenantId as string).eq("active", true).order("sort_order"),
        supabase.from("grooming_instruction_options" as any).select("group_id, code, label, no_action").eq("tenant_id", tenantId as string).eq("active", true),
      ]);
      if (instRes.error) throw instRes.error;
      if (groupsRes.error) throw groupsRes.error;
      if (optsRes.error) throw optsRes.error;
      const groups = (groupsRes.data ?? []) as any[];
      const opts = (optsRes.data ?? []) as any[];
      const optLabel = (groupId: string, code: string) =>
        opts.find((o) => o.group_id === groupId && o.code === code);
      const out: Record<string, string[]> = {};
      for (const row of (instRes.data ?? []) as any[]) {
        const lines: string[] = [];
        const selections = (row.selections ?? {}) as Record<string, unknown>;
        for (const g of groups) {
          const v = selections[g.code];
          if (v === null || v === undefined || v === "" || v === false) continue;
          if (g.kind === "bool") {
            if (v === true) lines.push(g.label);
            continue;
          }
          if (g.kind === "text" || g.kind === "number") {
            lines.push(`${g.label}: ${String(v)}`);
            continue;
          }
          const codes = Array.isArray(v) ? v : [v];
          const labels = codes
            .map((c) => optLabel(g.id, String(c)))
            .filter((o) => o && !o.no_action)
            .map((o) => o.label);
          if (labels.length) lines.push(`${g.label}: ${labels.join(", ")}`);
        }
        if (row.notes) lines.push(`Notes: ${row.notes}`);
        if (lines.length) out[row.booking_id] = lines;
      }
      return out;
    },
  });
}

// -------------------- Hotel & cattery --------------------

export interface HotelStayRow {
  id: string;
  booking_number: string;
  start_at: string;
  end_at: string | null;
  room: string;
  customer_name: string;
  customer_mobile: string | null;
  pets: { id: string; name: string | null; breed: string | null }[];
  feeding: string | null;
  medication: string | null;
  notes: string | null;
  arrivingToday: boolean;
  leavingToday: boolean;
}

export function useHotelSheet(tenantId: string | null | undefined, day: Date) {
  const { startIso, endIso } = dayBounds(day);
  return useQuery({
    queryKey: ["lists_hotel", tenantId, startIso],
    enabled: Boolean(tenantId),
    queryFn: async (): Promise<HotelStayRow[]> => {
      const { data, error } = await supabase
        .from("bookings")
        .select(`
          id, booking_number, start_at, end_at, status,
          resource:resources(name),
          customer:customers(full_name, mobile),
          booking_pets(room:resources!booking_pets_resource_id_fkey(name), pet:pets(id, name, breed)),
          details:hotel_booking_details(feeding_instructions, medication_instructions, additional_notes)
        `)
        .eq("tenant_id", tenantId as string)
        .in("service_type", ["hotel_dog", "hotel_cat"])
        .lt("start_at", endIso)
        .order("start_at", { ascending: true });
      if (error) throw error;
      return (data ?? [])
        .filter((b: any) => b.status !== "cancelled" && (!b.end_at || b.end_at > startIso))
        .map((b: any) => {
          const d = Array.isArray(b.details) ? b.details[0] : b.details;
          return {
            id: b.id,
            booking_number: b.booking_number,
            start_at: b.start_at,
            end_at: b.end_at,
            room: (b.booking_pets ?? []).map((bp: any) => `${bp.pet?.name ?? "Pet"}: ${bp.room?.name ?? "Unassigned"}`).join(" · ") || "Unassigned",
            customer_name: b.customer?.full_name ?? "—",
            customer_mobile: b.customer?.mobile ?? null,
            pets: (b.booking_pets ?? []).map((bp: any) => bp.pet).filter(Boolean),
            feeding: d?.feeding_instructions ?? null,
            medication: d?.medication_instructions ?? null,
            notes: d?.additional_notes ?? null,
            arrivingToday: b.start_at >= startIso && b.start_at < endIso,
            leavingToday: Boolean(b.end_at && b.end_at >= startIso && b.end_at < endIso),
          };
        });
    },
  });
}

// -------------------- Mobile vans --------------------

export interface VanStopRow {
  id: string;
  customer_id: string | null;
  service_address_id: string | null;
  resource_id: string | null;
  booking_group_id: string | null;
  booking_number: string;
  start_at: string;
  end_at: string | null;
  duration_minutes: number | null;
  van: string;
  customer_name: string;
  customer_number: string | null;
  customer_mobile: string | null;
  pets: GroomJobRow["pets"];
  package_name: string | null;
  address: string;
  access_notes: string | null;
  notes: string | null;
}

export function useVanSheet(tenantId: string | null | undefined, day: Date) {
  const { startIso, endIso } = dayBounds(day);
  return useQuery({
    queryKey: ["lists_vans", tenantId, startIso],
    enabled: Boolean(tenantId),
    queryFn: async (): Promise<VanStopRow[]> => {
      const { data, error } = await supabase
        .from("bookings")
        .select(`
          id, booking_number, start_at, end_at, status, service_address_text,
          customer_id, service_address_id, resource_id, booking_group_id,
          resource:resources(name),
          customer:customers(full_name, mobile, suburb, customer_number),
          address:customer_addresses!bookings_service_address_id_fkey(formatted_address, address_line_1, address_line_2, suburb, access_notes, gate_code),
          booking_pets(pet:pets(id, name, breed, sex, sterilised_status)),
          details:grooming_booking_details(duration_minutes, grooming_notes, package:grooming_packages(name))
        `)
        .eq("tenant_id", tenantId as string)
        .eq("service_type", "grooming_mobile")
        .gte("start_at", startIso)
        .lt("start_at", endIso)
        .order("start_at", { ascending: true });
      if (error) throw error;
      return (data ?? [])
        .filter((b: any) => b.status !== "cancelled")
        .map((b: any) => {
          const d = Array.isArray(b.details) ? b.details[0] : b.details;
          const a = Array.isArray(b.address) ? b.address[0] : b.address;
          const addr = bookingAddress(b.service_address_text, a);
          return {
            id: b.id,
            customer_id: b.customer_id ?? null,
            service_address_id: b.service_address_id ?? null,
            resource_id: b.resource_id ?? null,
            booking_group_id: b.booking_group_id ?? null,
            booking_number: b.booking_number,
            start_at: b.start_at,
            van: b.resource?.name ?? "Unassigned",
            end_at: b.end_at ?? null,
            duration_minutes: d?.duration_minutes ?? null,
            customer_name: b.customer?.full_name ?? "—",
            customer_number: b.customer?.customer_number ?? null,
            customer_mobile: b.customer?.mobile ?? null,
            pets: (b.booking_pets ?? []).map((bp: any) => bp.pet).filter(Boolean),
            package_name: d?.package?.name ?? null,
            address: addr || (b.customer?.suburb ?? "No address on file"),
            access_notes: [a?.access_notes, a?.gate_code ? `Gate code ${a.gate_code}` : null]
              .filter(Boolean)
              .join(" · ") || null,
            notes: d?.grooming_notes ?? null,
          };
        });
    },
  });
}
