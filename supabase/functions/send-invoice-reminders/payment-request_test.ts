import { hotelPaymentRequest, delivered } from "../_shared/hotel-payment-request.ts";

function equal(actual: unknown, expected: unknown) {
  if (actual !== expected) throw new Error(`Expected ${expected}, got ${actual}`);
}
Deno.test("14 days requires the entire unpaid balance", () => {
  equal(hotelPaymentRequest(1000, 500, 500, 14, 14, 50).required, 500);
});
Deno.test("beyond 14 days requests a 50 percent deposit", () => {
  equal(hotelPaymentRequest(1000, 0, 1000, 15, 14, 50).required, 500);
});
Deno.test("a paid deposit is not requested again", () => {
  equal(hotelPaymentRequest(1000, 500, 500, 15, 14, 50).required, 0);
});
Deno.test("blocked HTTP success is not delivery", () => {
  equal(delivered(true, { ok: false, blocked: true }), false);
});
Deno.test("a confirmed send is delivery", () => {
  equal(delivered(true, { ok: true }), true);
});