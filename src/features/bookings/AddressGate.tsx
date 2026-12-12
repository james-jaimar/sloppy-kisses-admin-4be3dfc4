import { useState } from "react";
import { MapPinOff, AlertTriangle } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import InlineAddressPicker, {
  emptyDraft,
  draftToPayload,
  type AddressDraft,
} from "@/features/customers/InlineAddressPicker";
import { useCreateCustomerAddress, useUpdateCustomerAddress } from "@/features/customers/addressQueries";
import { useUpdateBooking } from "./queries";
import { ADDRESS_GATE_COPY, bookingAddressState, bookingNeedsAddress, type AddressGateInput } from "./addressGate";

/** Small red pill for board cards and lists. */
export function AddressGateChip({ booking, compact }: { booking: AddressGateInput; compact?: boolean }) {
  const state = bookingAddressState(booking);
  if (state === "routable" || state === "not_required") return null;
  return (
    <span className="inline-flex items-center gap-1 rounded bg-destructive px-1.5 py-0.5 text-[11px] font-bold uppercase text-destructive-foreground">
      <MapPinOff className="h-3 w-3" />
      {compact ? "No address" : state === "missing" ? "No address" : "Address not verified"}
    </span>
  );
}

/** Bold banner shown at the top of a van booking that cannot be routed. */
export function AddressGateBanner({
  booking,
  tenantId,
}: {
  booking: AddressGateInput & { id: string; customer_id: string };
  tenantId: string | null;
}) {
  const [open, setOpen] = useState(false);
  const state = bookingAddressState(booking);
  if (state === "routable" || state === "not_required") return null;

  return (
    <>
      <div className="rounded-xl border-2 border-destructive bg-destructive/10 p-4">
        <div className="flex flex-wrap items-start gap-3">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-destructive" />
          <div className="min-w-0 flex-1">
            <div className="text-sm font-bold uppercase tracking-wide text-destructive">
              This job needs an address
            </div>
            <p className="mt-1 text-sm font-medium text-destructive">
              {ADDRESS_GATE_COPY[state]} Fix it before the day or the driver will not know where to go.
            </p>
          </div>
          <Button type="button" variant="destructive" size="sm" onClick={() => setOpen(true)}>
            Fix address
          </Button>
        </div>
      </div>
      <FixAddressDialog
        open={open}
        onOpenChange={setOpen}
        tenantId={tenantId}
        bookingId={booking.id}
        customerId={booking.customer_id}
        currentAddressId={booking.service_address_id ?? null}
      />
    </>
  );
}

/** The saved destination and driver notes for mobile grooming and transport. */
export function ServiceAddressCard({
  booking,
  tenantId,
}: {
  booking: {
    id: string;
    customer_id: string;
    service_type?: string | null;
    service_address_id?: string | null;
    service_place_id?: string | null;
    service_address_text?: string | null;
    service_suburb?: string | null;
    service_city?: string | null;
    service_postcode?: string | null;
    address?: {
      access_notes?: string | null;
      gate_code?: string | null;
      parking_notes?: string | null;
    } | null;
  };
  tenantId: string | null;
}) {
  const [open, setOpen] = useState(false);
  if (!bookingNeedsAddress(booking.service_type)) return null;

  const addressText = booking.service_address_text?.trim() ?? "";
  const location = [booking.service_suburb, booking.service_city, booking.service_postcode]
    .filter(Boolean)
    .join(" · ");
  const notes = [
    ["Gate code", booking.address?.gate_code],
    ["Access notes", booking.address?.access_notes],
    ["Parking notes", booking.address?.parking_notes],
  ].filter((note): note is [string, string] => Boolean(note[1]?.trim()));
  const mapsHref = addressText
    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(addressText)}${booking.service_place_id ? `&query_place_id=${encodeURIComponent(booking.service_place_id)}` : ""}`
    : null;

  return (
    <div className="sk-card p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Service address</div>
        <Button type="button" variant="outline" size="sm" onClick={() => setOpen(true)}>
          {addressText ? "Change address" : "Add address"}
        </Button>
      </div>
      {addressText ? (
        <div className="mt-3">
          <p className="text-sm font-medium">{addressText}</p>
          {location && <p className="mt-1 text-xs text-muted-foreground">{location}</p>}
        </div>
      ) : (
        <p className="mt-3 text-sm text-muted-foreground">No service address saved on this booking.</p>
      )}
      {notes.length > 0 && (
        <dl className="mt-4 grid gap-3 rounded-lg bg-muted/50 p-3 sm:grid-cols-3">
          {notes.map(([label, value]) => (
            <div key={label}>
              <dt className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">{label}</dt>
              <dd className="mt-1 whitespace-pre-wrap text-sm">{value}</dd>
            </div>
          ))}
        </dl>
      )}
      {mapsHref && (
        <a
          href={mapsHref}
          target="_blank"
          rel="noreferrer"
          className="mt-4 inline-flex text-sm font-medium text-sk-turquoise-dark hover:underline"
        >
          Open in Google Maps
        </a>
      )}
      <FixAddressDialog
        open={open}
        onOpenChange={setOpen}
        tenantId={tenantId}
        bookingId={booking.id}
        customerId={booking.customer_id}
        currentAddressId={booking.service_address_id ?? null}
      />
    </div>
  );
}

export function FixAddressDialog({
  open,
  onOpenChange,
  tenantId,
  bookingId,
  customerId,
  currentAddressId,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  tenantId: string | null;
  bookingId: string;
  customerId: string;
  currentAddressId: string | null;
}) {
  const [addressId, setAddressId] = useState<string | null>(currentAddressId);
  const [draft, setDraft] = useState<AddressDraft>({ ...emptyDraft });
  const [editingId, setEditingId] = useState<string | null>(null);
  const update = useUpdateBooking(tenantId ?? "");
  const createAddress = useCreateCustomerAddress(tenantId, customerId);
  const updateAddress = useUpdateCustomerAddress(tenantId, customerId);

  const hasDraft = Boolean(draft.google_place_id || draft.address_line_1 || draft.formatted_address);
  const saving = update.isPending || createAddress.isPending || updateAddress.isPending;

  async function save() {
    try {
      let targetId = addressId;
      if (!targetId && hasDraft) {
        const payload = draftToPayload(draft);
        if (editingId) {
          await updateAddress.mutateAsync({ id: editingId, patch: payload as any });
          targetId = editingId;
        } else {
          const created = await createAddress.mutateAsync({
            label: "Service address",
            address_type: "service",
            ...payload,
          } as any);
          targetId = created.id;
        }
      }
      if (!targetId) {
        toast.error("Search for the address or pick a saved one first");
        return;
      }
      await update.mutateAsync({ id: bookingId, patch: { service_address_id: targetId } as any });
      toast.success("Address saved onto the booking");
      setDraft({ ...emptyDraft });
      setEditingId(null);
      onOpenChange(false);
    } catch (e: any) {
      toast.error(e?.message ?? "Could not save the address");
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[85dvh] w-[calc(100vw-2rem)] max-w-lg flex-col gap-0 overflow-hidden p-0 sm:w-full">
        <DialogHeader className="shrink-0 border-b border-border p-4 sm:p-5">
          <DialogTitle>Set the service address</DialogTitle>
        </DialogHeader>
        <div className="min-w-0 flex-1 space-y-4 overflow-y-auto p-4 sm:p-5">
          <p className="text-sm text-muted-foreground">
            Search for the address on Google so the van can navigate to it. It is saved on the customer's
            profile too, so you only ever do this once.
          </p>
          <InlineAddressPicker
            customerId={customerId}
            tenantId={tenantId}
            value={addressId}
            onChange={setAddressId}
            draft={draft}
            onDraftChange={(patch) => setDraft((d) => ({ ...d, ...patch }))}
            editingId={editingId}
            onEditingIdChange={setEditingId}
          />
        </div>
        <div className="flex shrink-0 flex-col-reverse gap-2 border-t border-border p-4 sm:flex-row sm:justify-end sm:p-5">
          <Button type="button" variant="outline" className="w-full sm:w-auto" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            type="button"
            className="w-full sm:w-auto"
            onClick={save}
            disabled={saving || (!addressId && !hasDraft)}
          >
            {saving ? "Saving…" : "Save address"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}