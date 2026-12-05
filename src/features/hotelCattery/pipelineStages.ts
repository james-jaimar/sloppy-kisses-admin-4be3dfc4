export const HOTEL_PIPELINE_STAGES: { key: string; label: string }[] = [
  { key: "ready_to_invoice", label: "Ready to invoice" },
  { key: "action", label: "Needs action" },
  { key: "draft", label: "Enquiries & drafts" },
  { key: "needs_info", label: "Needs info" },
  { key: "pending_payment", label: "Awaiting payment" },
  { key: "confirmed", label: "Confirmed" },
  { key: "all", label: "All" },
];

export function pipelineStageFromParam(value: string | null): string {
  return HOTEL_PIPELINE_STAGES.some(stage => stage.key === value) ? String(value) : "ready_to_invoice";
}

export function matchesPipelineStage(status: string, stage: string, ready = false): boolean {
  if (stage === "ready_to_invoice") return ready;
  if (stage === "all") return true;
  if (stage === "action") return status !== "confirmed";
  return status === stage;
}
