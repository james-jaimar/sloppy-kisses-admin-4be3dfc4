import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";

const calls: any[] = [];
const delivery = vi.hoisted(() => ({ status: "sent", error: null as string | null, dispatchError: null as { message: string } | null }));
vi.mock("@/lib/supabase/client", () => {
  const chain: any = {
    update: (v: any) => { calls.push(["update", v]); return chain; },
    eq: (k: string, v: string) => { calls.push(["eq", k, v]); return chain; },
    select: () => chain,
    single: async () => ({ data: { status: delivery.status, error: delivery.error }, error: null }),
    then: (resolve: any) => resolve({ data: [{ id: "e1" }], error: null }),
  };
  return { supabase: { from: () => chain, functions: { invoke: async (name: string, args: unknown) => {
    calls.push(["invoke", name, args]); return { error: delivery.dispatchError };
  } } } };
});
import { useClearNotificationWarning, useResendNotification } from "./queries";

beforeEach(() => { calls.length = 0; delivery.status = "sent"; delivery.error = null; delivery.dispatchError = null; });

function setupResend() {
  const qc = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
  const spy = vi.spyOn(qc, "invalidateQueries");
  const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={qc}>{children}</QueryClientProvider>;
  return { ...renderHook(() => useResendNotification("t1"), { wrapper }), spy };
}

describe("immediate Comms resend", () => {
  it("targets only the selected message and confirms sent status from the tenant's record", async () => {
    const { result, spy } = setupResend();
    let status; await act(async () => { status = await result.current.mutateAsync("e1"); });
    expect(status).toBe("sent");
    expect(calls).toContainEqual(["invoke", "send-notifications", { body: { event_id: "e1" } }]);
    expect(calls).toContainEqual(["eq", "tenant_id", "t1"]);
    expect(calls.filter(c => c[0] === "update")).toHaveLength(0);
    expect(spy).toHaveBeenCalledWith({ queryKey: ["email_delivery"] });
  });
  it("reports quiet-hours deferral as pending, not sent", async () => {
    delivery.status = "pending";
    const { result } = setupResend();
    let status; await act(async () => { status = await result.current.mutateAsync("e1"); });
    expect(status).toBe("pending");
  });
  it("does not report blocked delivery as sent", async () => {
    delivery.status = "blocked"; delivery.error = "Outbound email is locked";
    const { result, spy } = setupResend();
    await act(async () => { await expect(result.current.mutateAsync("e1")).rejects.toThrow("Outbound email is locked"); });
    expect(spy).toHaveBeenCalledWith({ queryKey: ["notification_events"] });
  });
  it("does not report missing-recipient or opted-out delivery as sent", async () => {
    delivery.status = "skipped"; delivery.error = "No recipient";
    const { result } = setupResend();
    await act(async () => { await expect(result.current.mutateAsync("e1")).rejects.toThrow("No recipient"); });
  });
  it("refreshes the outbox even if immediate delivery cannot be confirmed", async () => {
    delivery.dispatchError = { message: "Network failure" };
    const { result, spy } = setupResend();
    await act(async () => { await expect(result.current.mutateAsync("e1")).rejects.toThrow("Check Outbox"); });
    expect(spy).toHaveBeenCalledWith({ queryKey: ["nav-badges", "comms_failed", "t1"] });
  });
});

describe("clearing comms warnings", () => {
  it("only clears a failed message and refreshes the red count", async () => {
    const qc = new QueryClient(); const spy = vi.spyOn(qc, "invalidateQueries");
    const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={qc}>{children}</QueryClientProvider>;
    const { result } = renderHook(() => useClearNotificationWarning("t1"), { wrapper });
    await act(() => result.current.mutateAsync("e1"));
    expect(calls).toContainEqual(["update", { status: "skipped" }]);
    expect(calls).toContainEqual(["eq", "status", "failed"]);
    expect(spy).toHaveBeenCalledWith({ queryKey: ["nav-badges", "comms_failed", "t1"] });
  });
});
