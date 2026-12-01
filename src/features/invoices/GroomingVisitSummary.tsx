import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { invoiceGroomingVisits } from "../../../supabase/functions/_shared/grooming-visits-read";

export function GroomingVisitDetails({ visits }: { visits: { summary: string }[] }) {
  if (!visits.length) return null;
  return <section className="my-4 border-l-2 border-primary pl-3">
    <h3 className="text-sm font-semibold">Grooming visit{visits.length > 1 ? "s" : ""}</h3>
    {visits.map((visit, i) => <p key={i} className="mt-1 text-sm text-muted-foreground">{visit.summary}</p>)}
  </section>;
}

export function GroomingVisitSummary({ invoiceId }: { invoiceId: string }) {
  const q = useQuery({
    queryKey: ["invoice_grooming_visits", invoiceId],
    queryFn: async () => {
      const { data: invoice, error } = await supabase.from("invoices").select("id, tenant_id, customer_id, booking_id").eq("id", invoiceId).maybeSingle();
      if (error) throw error;
      return invoice ? invoiceGroomingVisits(supabase, invoice) : [];
    },
  });
  if (q.isError) return <p className="text-sm text-destructive">Could not load grooming visit details.</p>;
  return <GroomingVisitDetails visits={q.data ?? []} />;
}