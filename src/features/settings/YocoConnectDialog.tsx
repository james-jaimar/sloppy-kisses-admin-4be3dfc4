import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ModalShell } from "@/components/modals/ModalShell";
import { supabase } from "@/lib/supabase/client";

/** Saves the tenant's Yoco secret key; the backend validates it and registers the payment webhook with Yoco. */
export default function YocoConnectDialog({ tenantId, connected, onClose }: { tenantId: string; connected: boolean; onClose: () => void }) {
  const qc = useQueryClient();
  const [key, setKey] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const valid = /^sk_(test|live)_/.test(key.trim());
  async function submit() {
    setBusy(true);
    try {
      const { data, error } = await supabase.functions.invoke("yoco-connect", { body: { tenant_id: tenantId, secret_key: key.trim() } });
      if (error) {
        const body = await (error as any).context?.json?.().catch(() => null);
        throw new Error(typeof body?.error === "string" ? body.error : "Could not connect Yoco");
      }
      if (!data?.ok) throw new Error("Could not connect Yoco");
      await qc.invalidateQueries({ queryKey: ["payment_providers"] });
      toast.success("Yoco connected successfully");
      onClose();
    } catch (e) { toast.error(e instanceof Error ? e.message : "Could not connect Yoco"); }
    finally { setBusy(false); }
  }
  return <ModalShell title="Connect Yoco online payments" onClose={onClose} className="rounded-lg"
    footer={<div className="flex justify-end gap-2"><Button variant="outline" onClick={onClose}>Cancel</Button><Button disabled={!valid || busy} onClick={submit}>{busy ? "Connecting…" : "Connect"}</Button></div>}>
    <div className="space-y-4 p-5 text-sm">
      <p className="text-muted-foreground">In the Yoco Business Portal go to <b>Selling Online → Payment Gateway</b> and copy your <b>Secret key</b>. A test key (sk_test_…) takes test cards only; a live key (sk_live_…) takes real payments.</p>
      {connected && <p className="font-medium">Yoco is already connected. Entering a new key replaces it.</p>}
      <label className="block">Secret key
        <div className="mt-1 flex gap-2">
          <input type={show ? "text" : "password"} autoComplete="off" className="h-10 w-full rounded-md border border-input bg-background px-3 font-mono" maxLength={300}
            value={key} onChange={e => setKey(e.target.value)} placeholder="sk_test_..." />
          <Button type="button" variant="outline" onClick={() => setShow(s => !s)}>{show ? "Hide" : "Show"}</Button>
        </div>
      </label>
      <p className="text-xs text-muted-foreground">Payment notifications are set up with Yoco automatically. Online payments are recorded here only — they are not sent to Xero.</p>
    </div>
  </ModalShell>;
}
