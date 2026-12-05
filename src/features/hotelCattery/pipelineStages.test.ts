import { describe, expect, it } from "vitest";
import { matchesPipelineStage, pipelineStageFromParam } from "./pipelineStages";

describe("matchesPipelineStage", () => {
  it("Needs action excludes confirmed stays but includes every review status", () => {
    for (const s of ["draft", "requested", "needs_info", "approved", "pending_payment"]) {
      expect(matchesPipelineStage(s, "action")).toBe(true);
    }
    expect(matchesPipelineStage("confirmed", "action")).toBe(false);
  });

  it("specific stages match only their own status", () => {
    expect(matchesPipelineStage("draft", "draft")).toBe(true);
    expect(matchesPipelineStage("requested", "draft")).toBe(false);
    expect(matchesPipelineStage("needs_info", "needs_info")).toBe(true);
    expect(matchesPipelineStage("pending_payment", "pending_payment")).toBe(true);
    expect(matchesPipelineStage("confirmed", "confirmed")).toBe(true);
    expect(matchesPipelineStage("draft", "confirmed")).toBe(false);
  });

  it("All matches every status", () => {
    for (const s of ["draft", "requested", "needs_info", "approved", "pending_payment", "confirmed"]) {
      expect(matchesPipelineStage(s, "all")).toBe(true);
    }
  });
});

describe("Ready to invoice stage", () => {
  it("opens ready invoices by default and honours the hotel shortcut", () => {
    expect(pipelineStageFromParam(null)).toBe("ready_to_invoice");
    expect(pipelineStageFromParam("ready_to_invoice")).toBe("ready_to_invoice");
    expect(pipelineStageFromParam("invalid")).toBe("ready_to_invoice");
  });

  it("retains other stage selections in the URL", () => {
    expect(pipelineStageFromParam("action")).toBe("action");
    expect(pipelineStageFromParam("confirmed")).toBe("confirmed");
  });
  it("uses invoice readiness instead of booking status", () => {
    expect(matchesPipelineStage("needs_info", "ready_to_invoice", true)).toBe(true);
    expect(matchesPipelineStage("needs_info", "ready_to_invoice", false)).toBe(false);
  });
});
