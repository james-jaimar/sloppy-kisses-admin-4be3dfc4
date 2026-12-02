import { describe, expect, it } from "vitest";
import { createHmac } from "node:crypto";
import { toCents, verifyYocoWebhook, yocoModeFromKey } from "../../../supabase/functions/_shared/yoco";

const secret = "whsec_" + Buffer.from("super-secret-key-bytes").toString("base64");
const sign = (id: string, ts: string, body: string) =>
  "v1," + createHmac("sha256", Buffer.from("super-secret-key-bytes")).update(`${id}.${ts}.${body}`).digest("base64");

describe("Yoco online payments", () => {
  it("charges the invoice balance in cents", () => { expect(toCents(545)).toBe(54500); expect(toCents(10457.5)).toBe(1045750); });
  it("takes test or live mode from the key", () => {
    expect(yocoModeFromKey("sk_test_abc")).toBe("test"); expect(yocoModeFromKey("sk_live_abc")).toBe("live"); expect(yocoModeFromKey("pk_test_abc")).toBeNull();
  });
  const body = '{"type":"payment.succeeded"}';
  it("accepts a correctly signed notification", async () => {
    expect(await verifyYocoWebhook({ secret, id: "evt_1", timestamp: "1000", signature: sign("evt_1", "1000", body), body, nowSec: 1010 })).toBe(true);
  });
  it("rejects tampered, unsigned or stale notifications", async () => {
    const signature = sign("evt_1", "1000", body);
    expect(await verifyYocoWebhook({ secret, id: "evt_1", timestamp: "1000", signature, body: body + " ", nowSec: 1010 })).toBe(false);
    expect(await verifyYocoWebhook({ secret, id: "evt_1", timestamp: "1000", signature: null, body, nowSec: 1010 })).toBe(false);
    expect(await verifyYocoWebhook({ secret, id: "evt_1", timestamp: "1000", signature, body, nowSec: 2000 })).toBe(false);
  });
});
