// Pure Yoco Online Checkout helpers shared by edge functions and frontend tests.
// Docs: https://developer.yoco.com/online/api-reference — webhooks follow the Standard Webhooks scheme.

export const YOCO_API = "https://payments.yoco.com/api";

export function yocoModeFromKey(key: string): "test" | "live" | null {
  if (/^sk_test_/.test(key)) return "test";
  if (/^sk_live_/.test(key)) return "live";
  return null;
}

/** Rand balance → integer cents, as Yoco requires. */
export function toCents(amount: number): number {
  return Math.round(Number(amount) * 100);
}

function b64ToBytes(b64: string): Uint8Array<ArrayBuffer> {
  const bin = atob(b64);
  const out = new Uint8Array(new ArrayBuffer(bin.length));
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

function bytesToB64(bytes: ArrayBuffer): string {
  let s = "";
  for (const b of new Uint8Array(bytes)) s += String.fromCharCode(b);
  return btoa(s);
}

/**
 * Verify a Yoco webhook: HMAC-SHA256 over `${webhook-id}.${webhook-timestamp}.${rawBody}`
 * using the base64 part of the `whsec_` secret; header is space-separated `v1,<sig>` entries.
 * Rejects timestamps more than `toleranceSec` from now to stop replays.
 */
export async function verifyYocoWebhook(opts: {
  secret: string; id: string | null; timestamp: string | null; signature: string | null; body: string;
  nowSec?: number; toleranceSec?: number;
}): Promise<boolean> {
  const { secret, id, timestamp, signature, body } = opts;
  if (!secret || !id || !timestamp || !signature) return false;
  const ts = Number(timestamp);
  const now = opts.nowSec ?? Math.floor(Date.now() / 1000);
  if (!Number.isFinite(ts) || Math.abs(now - ts) > (opts.toleranceSec ?? 180)) return false;
  const key = await crypto.subtle.importKey("raw", b64ToBytes(secret.replace(/^whsec_/, "")),
    { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const expected = bytesToB64(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(`${id}.${timestamp}.${body}`)));
  return signature.split(" ").some((part) => {
    const [ver, sig] = part.split(",");
    if (ver !== "v1" || !sig || sig.length !== expected.length) return false;
    let diff = 0;
    for (let i = 0; i < sig.length; i++) diff |= sig.charCodeAt(i) ^ expected.charCodeAt(i);
    return diff === 0;
  });
}
