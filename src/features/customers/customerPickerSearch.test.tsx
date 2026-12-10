import { renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { customerPickerFilters, useCustomerPickerSearch } from "./customerPickerSearch";

const mock = vi.hoisted(() => ({ from: vi.fn(), data: [] as unknown[] }));
vi.mock("@/lib/supabase/client", () => ({ supabase: { from: mock.from } }));

let builder: Record<string, ReturnType<typeof vi.fn>>;
beforeEach(() => {
  mock.data = [];
  mock.from.mockReset();
  builder = Object.fromEntries(["select", "eq", "order", "limit", "abortSignal", "or"].map(key => [key, vi.fn().mockReturnThis()]));
  Object.assign(builder, { then: (resolve: (value: unknown) => unknown) => Promise.resolve({ data: mock.data, error: null }).then(resolve) });
  mock.from.mockReturnValue(builder);
});

function wrapper() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

describe("customer picker search", () => {
  it("keeps multi-word matching across all six fields", () => {
    expect(customerPickerFilters(' James  Haw(kins), ')).toEqual([
      "full_name.ilike.%James%,first_name.ilike.%James%,last_name.ilike.%James%,email.ilike.%James%,mobile.ilike.%James%,customer_number.ilike.%James%",
      "full_name.ilike.%Hawkins%,first_name.ilike.%Hawkins%,last_name.ilike.%Hawkins%,email.ilike.%Hawkins%,mobile.ilike.%Hawkins%,customer_number.ilike.%Hawkins%",
    ]);
  });

  it("reads only picker fields, scopes the tenant and fetches one extra match without counts", async () => {
    mock.data = Array.from({ length: 26 }, (_, id) => ({ id: String(id), full_name: `Customer ${id}` }));
    const { result } = renderHook(() => useCustomerPickerSearch("tenant-one", "SK005", true), { wrapper: wrapper() });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(builder.select).toHaveBeenCalledWith("id, full_name, customer_number, email, mobile");
    expect(builder.eq).toHaveBeenCalledWith("tenant_id", "tenant-one");
    expect(builder.limit).toHaveBeenCalledWith(26);
    expect(builder.abortSignal).toHaveBeenCalledWith(expect.any(AbortSignal));
    expect(builder.or).toHaveBeenCalledWith(expect.stringContaining("customer_number.ilike.%SK005%"));
    expect(result.current.data?.rows).toHaveLength(25);
    expect(result.current.data?.hasMore).toBe(true);
  });

  it("does not query a closed picker or a missing tenant", () => {
    renderHook(() => useCustomerPickerSearch("tenant-one", "James", false), { wrapper: wrapper() });
    renderHook(() => useCustomerPickerSearch(null, "James", true), { wrapper: wrapper() });
    expect(mock.from).not.toHaveBeenCalled();
  });

  it("reuses recent searches when the picker reopens", async () => {
    const { result, rerender } = renderHook(({ enabled }) => useCustomerPickerSearch("tenant-one", "James", enabled), { initialProps: { enabled: true }, wrapper: wrapper() });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    rerender({ enabled: false });
    rerender({ enabled: true });
    expect(mock.from).toHaveBeenCalledTimes(1);
    expect(result.current.data?.hasMore).toBe(false);
  });
});