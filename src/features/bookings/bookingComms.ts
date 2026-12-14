export type BookingNotificationBody = {
  booking_id: string;
  group_booking_ids?: string[];
};

export type BookingNotificationInvoker = (body: BookingNotificationBody) => Promise<unknown>;

/**
 * Start delivery without making staff wait for PDF generation or SMTP.
 * The booking and notification events are already persisted before this runs.
 */
export function startCombinedComms(
  bookingIds: string[],
  invoke: BookingNotificationInvoker,
): void {
  void (async () => {
    for (const [index, bookingId] of bookingIds.entries()) {
      try {
        await invoke({
          booking_id: bookingId,
          ...(index === 0 ? { group_booking_ids: bookingIds } : {}),
        });
      } catch (err) {
        // Delivery remains visible and retryable from the notification event log.
        console.warn("Combined booking emails could not be sent", err);
      }
    }
  })();
}
