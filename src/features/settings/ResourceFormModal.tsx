import { useState } from "react";
import { toast } from "sonner";
import { ModalShell } from "@/components/modals/ModalShell";
import {
  RESOURCE_TYPES,
  useCreateResource,
  useUpdateResource,
  type ResourceRow,
  type ResourceInput,
} from "./resourceQueries";
import type { ResourceType } from "@/features/bookings/queries";

const inputCls =
  "h-10 w-full rounded-lg border border-border bg-white px-3 text-sm outline-none focus:ring-2 focus:ring-sk-coral/40";

interface Props {
  tenantId: string;
  resource?: ResourceRow | null;
  onClose: () => void;
  /** Lock the type picker (e.g. the Groomers screen only manages groomers). */
  lockType?: ResourceType;
}

export function ResourceFormModal({ tenantId, resource, onClose, lockType }: Props) {
  const isEdit = Boolean(resource);
  const [name, setName] = useState(resource?.name ?? "");
  const [type, setType] = useState<ResourceType>(resource?.type ?? lockType ?? "inhouse_grooming");
  const [description, setDescription] = useState(resource?.description ?? "");
  const [colour, setColour] = useState<string>(resource?.colour ?? "#F97362");
  const [workdayStart, setWorkdayStart] = useState<string>((resource?.workday_start ?? "08:00").slice(0, 5));
  const [workdayEnd, setWorkdayEnd] = useState<string>((resource?.workday_end ?? "17:00").slice(0, 5));
  const [capacity, setCapacity] = useState<string>(
    resource?.capacity != null ? String(resource.capacity) : "",
  );
  const [sortOrder, setSortOrder] = useState<string>(
    resource?.sort_order != null ? String(resource.sort_order) : "100",
  );
  const [hotelSpecies, setHotelSpecies] = useState<"dog" | "other">(resource?.hotel_species === "other" ? "other" : "dog");
  const [active, setActive] = useState(resource?.active ?? true);

  const create = useCreateResource(tenantId);
  const update = useUpdateResource(tenantId);
  const saving = create.isPending || update.isPending;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return toast.error("Name is required");
    const patch: ResourceInput = {
      name: trimmed,
      type,
      hotel_species: type === "hotel_area" ? hotelSpecies : type === "cattery_area" ? "cat" : null,
      description: description.trim() || null,
      capacity: capacity.trim() ? Number(capacity) : null,
      sort_order: sortOrder.trim() ? Number(sortOrder) : 100,
      active,
      colour: colour || null,
      workday_start: workdayStart || null,
      workday_end: workdayEnd || null,
    };
    try {
      if (isEdit && resource) {
        await update.mutateAsync({ id: resource.id, patch });
        toast.success("Resource updated");
      } else {
        await create.mutateAsync(patch);
        toast.success("Resource added");
      }
      onClose();
    } catch (err: any) {
      toast.error(err?.message ?? "Failed to save resource");
    }
  }

  return (
    <ModalShell
      title={isEdit ? "Edit resource" : "New resource"}
      subtitle="Groomers, mobile vans, kennels, runs — anything a booking can be assigned to."
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-4 p-6">
        <div>
          <div className="mb-1 text-sm font-medium">Name</div>
          <input value={name} onChange={(e) => setName(e.target.value)} className={inputCls} autoFocus />
        </div>
        <div>
          <div className="mb-1 text-sm font-medium">Type</div>
          <select
            value={type}
            disabled={Boolean(lockType)}
            onChange={(e) => setType(e.target.value as ResourceType)}
            className={inputCls + (lockType ? " bg-muted text-muted-foreground" : "")}
          >
            {RESOURCE_TYPES.map((r) => (
              <option key={r.value} value={r.value}>{r.label}</option>
            ))}
          </select>
        </div>
        {type === "hotel_area" && <label className="block text-sm font-medium">
          Hotel species
          <select aria-label="Hotel species" value={hotelSpecies} onChange={e => setHotelSpecies(e.target.value as "dog" | "other")} className={inputCls + " mt-1"}>
            <option value="dog">Dog</option><option value="other">Bird / Other</option>
          </select>
          <span className="mt-1 block text-xs text-muted-foreground">Only pets of this species can use this area.</span>
        </label>}
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <div className="mb-1 text-sm font-medium">Diary colour</div>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={colour}
                onChange={(e) => setColour(e.target.value)}
                className="h-10 w-14 cursor-pointer rounded-lg border border-border bg-white p-1"
              />
              <span className="text-xs text-muted-foreground">Shown on the diary lane.</span>
            </div>
          </div>
          <div>
            <div className="mb-1 text-sm font-medium">Starts</div>
            <input type="time" value={workdayStart} onChange={(e) => setWorkdayStart(e.target.value)} className={inputCls} />
          </div>
          <div>
            <div className="mb-1 text-sm font-medium">Finishes</div>
            <input type="time" value={workdayEnd} onChange={(e) => setWorkdayEnd(e.target.value)} className={inputCls} />
          </div>
        </div>
        <div>
          <div className="mb-1 text-sm font-medium">Description</div>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={2}
            className="w-full rounded-lg border border-border bg-white p-3 text-sm outline-none focus:ring-2 focus:ring-sk-coral/40"
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <div className="mb-1 text-sm font-medium">
              {type === "hotel_area" || type === "cattery_area" ? "Pens / spaces" : "Capacity"}
            </div>
            <input
              type="number"
              min={0}
              value={capacity}
              onChange={(e) => setCapacity(e.target.value)}
              placeholder={type === "hotel_area" || type === "cattery_area" ? "e.g. 12 pens" : "e.g. 24 for daycare"}
              className={inputCls}
            />
            <div className="mt-1 text-[11px] text-muted-foreground">
              {type === "hotel_area" || type === "cattery_area"
                ? "How many pets can stay here at once. Used for occupancy and overbooking checks."
                : "Leave blank for no limit."}
            </div>
          </div>
          <div>
            <div className="mb-1 text-sm font-medium">Sort order</div>
            <input
              type="number"
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value)}
              className={inputCls}
            />
          </div>
        </div>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} className="h-4 w-4" />
          Active (available for new bookings)
        </label>

        <div className="flex items-center justify-end gap-2 border-t border-border pt-4">
          <button type="button" onClick={onClose} className="h-10 rounded-lg border border-border px-4 text-sm font-medium hover:bg-muted">
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="h-10 rounded-lg bg-sk-coral px-4 text-sm font-semibold text-white hover:bg-sk-coral-dark disabled:opacity-60"
          >
            {saving ? "Saving…" : isEdit ? "Save changes" : "Add resource"}
          </button>
        </div>
      </form>
    </ModalShell>
  );
}