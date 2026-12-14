import { describe, expect, it, vi } from "vitest";
import { startCombinedComms, type BookingNotificationBody } from "./bookingComms";

function deferred() {
  let resolve!: () => void;
  let reject!: (error: Error) => void;
  const promise = new Promise<void>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

describe("startCombinedComms", () => {
  it("returns before the first email dispatch finishes", async () => {
    const first = deferred();
    const invoke = vi.fn(() => first.promise);

    const result = startCombinedComms(["booking-1"], invoke);

    expect(result).toBeUndefined();
    expect(invoke).toHaveBeenCalledWith({ booking_id: "booking-1", group_booking_ids: ["booking-1"] });
    first.resolve();
    await first.promise;
  });

  it("continues dispatching the remaining bookings in the background", async () => {
    const calls: BookingNotificationBody[] = [];
    const attempts: Array<ReturnType<typeof deferred>> = [];
    const invoke = vi.fn((body: BookingNotificationBody) => {
      calls.push(body);
      const attempt = deferred();
      attempts.push(attempt);
      return attempt.promise;
    });

    startCombinedComms(["booking-1", "booking-2"], invoke);
    expect(invoke).toHaveBeenCalledTimes(1);

    attempts[0].resolve();
    await vi.waitFor(() => expect(invoke).toHaveBeenCalledTimes(2));
    expect(calls).toEqual([
      { booking_id: "booking-1", group_booking_ids: ["booking-1", "booking-2"] },
      { booking_id: "booking-2" },
    ]);
    attempts[1].resolve();
  });

  it("keeps later deliveries going after an email dispatch failure", async () => {
    const warning = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const first = deferred();
    const invoke = vi.fn()
      .mockImplementationOnce(() => first.promise)
      .mockResolvedValueOnce({});

    startCombinedComms(["booking-1", "booking-2"], invoke);
    first.reject(new Error("SMTP unavailable"));

    await vi.waitFor(() => expect(invoke).toHaveBeenCalledTimes(2));
    expect(invoke).toHaveBeenLastCalledWith({ booking_id: "booking-2" });
    warning.mockRestore();
  });
});
