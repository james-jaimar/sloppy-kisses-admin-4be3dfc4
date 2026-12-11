import { useState } from "react";
import { Files } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { buildGroomingJobCards, downloadGroomingJobCards } from "./jobCardsPdf";
import { pdfDay } from "./sheetPdf";
import { useGroomingJobCardData, type GroomJobRow, type PetAlerts } from "./queries";

export function GroomingJobCardsButton({
  tenantId,
  jobs,
  day,
  waitingNumbers,
  alerts,
}: {
  tenantId: string | null;
  jobs: GroomJobRow[];
  day: Date;
  waitingNumbers: Map<string, number>;
  alerts: Record<string, PetAlerts>;
}) {
  const [busy, setBusy] = useState(false);
  const preferences = useGroomingJobCardData(tenantId, jobs);

  const download = async () => {
    if (preferences.error) {
      toast.error("Grooming preferences couldn't load. Please refresh and try again.");
      return;
    }
    if (!preferences.data) return;
    setBusy(true);
    try {
      const cards = buildGroomingJobCards({
        jobs,
        waitingNumbers,
        catalog: preferences.data,
        alerts,
        dateLabel: day.toLocaleDateString("en-ZA", { day: "2-digit", month: "short", year: "numeric" }),
      });
      await downloadGroomingJobCards(cards, preferences.data, `grooming-job-cards-${pdfDay(day)}.pdf`);
      toast.success("Grooming sheets downloaded");
    } catch {
      toast.error("Couldn't create the grooming sheets. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Button
      type="button"
      onClick={download}
      disabled={busy || preferences.isLoading || !jobs.length}
      title="One A5 card per dog, two cards per landscape A4 page"
      className="mb-3 h-10 gap-2 rounded-xl px-4 text-sm font-semibold"
    >
      <Files className="h-4 w-4" aria-hidden="true" />
      {busy || preferences.isLoading ? "Preparing job cards…" : "Grooming job cards"}
    </Button>
  );
}
