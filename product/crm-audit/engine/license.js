// Offline license keys: "<base64url(JSON payload)>.<base64url(ECDSA P-256 / SHA-256 signature, IEEE P1363)>".
// Payload: {v:1, sub:<random order reference, e.g. "ord_8f3k2m9q">, plan:"pro"|"agency", exp:"YYYY-MM-DD",
// seats?:n}. sub is NOT derived from the buyer's email (an unsalted email hash can be confirmed by guessing).
// Only the PUBLIC key ships in the page. Client-side gating can be bypassed by editing the page; this is an
// accepted, documented risk (research/phase4_launch/05_SECURITY_REVIEW.md, 10_LICENSING_DECISION in docs).

// Order references revoked after refunds/chargebacks; shipped with each release (see docs/RUNBOOK.md).
export const REVOKED_SUBS = new Set([]);

const b64urlToBytes = (s) => {
  const b64 = s.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((s.length + 3) % 4);
  const bin = atob(b64);
  return Uint8Array.from(bin, (ch) => ch.charCodeAt(0));
};
export const bytesToB64url = (bytes) =>
  btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

export async function verifyLicense(key, publicJwk, now = new Date()) {
  try {
    if (!publicJwk) return { valid: false, reason: "no public key configured" };
    const parts = String(key || "").trim().split(".");
    if (parts.length !== 2) return { valid: false, reason: "malformed key" };
    const [payloadPart, sigPart] = parts;
    const pub = await crypto.subtle.importKey("jwk", publicJwk, { name: "ECDSA", namedCurve: "P-256" }, false,
      ["verify"]);
    const ok = await crypto.subtle.verify({ name: "ECDSA", hash: "SHA-256" }, pub, b64urlToBytes(sigPart),
      new TextEncoder().encode(payloadPart));
    if (!ok) return { valid: false, reason: "signature does not match" };
    const payload = JSON.parse(new TextDecoder().decode(b64urlToBytes(payloadPart)));
    if (payload.v !== 1 || !payload.plan) return { valid: false, reason: "unsupported key version" };
    // exp is required and must be a real calendar date (fail closed on seller mistakes such as "someday").
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(payload.exp || ""));
    const expDate = m ? new Date(Date.UTC(+m[1], +m[2] - 1, +m[3], 23, 59, 59)) : null;
    if (!expDate || expDate.getUTCMonth() !== +m[2] - 1 || expDate.getUTCDate() !== +m[3])
      return { valid: false, reason: "key has no valid expiry date" };
    if (expDate < now) return { valid: false, reason: "key expired" };
    if (REVOKED_SUBS.has(String(payload.sub))) return { valid: false, reason: "key revoked" };
    return { valid: true, plan: payload.plan, exp: payload.exp, sub: payload.sub ? String(payload.sub) : null,
      seats: Number.isInteger(payload.seats) ? payload.seats : null };
  } catch (err) {
    return { valid: false, reason: "invalid key" };
  }
}

// Seller-side: a license payload with a random order reference (no personal data). plan: "pro" | "agency".
export function newLicensePayload({ plan = "pro", exp = "2099-12-31", seats = null, orderRef = null } = {}) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(exp)) throw new Error("exp must be YYYY-MM-DD");
  const rnd = crypto.getRandomValues(new Uint8Array(8));
  const sub = orderRef || "ord_" + [...rnd].map((b) => "abcdefghijkmnpqrstuvwxyz23456789"[b % 32]).join("");
  if (!/^[A-Za-z0-9_-]{4,40}$/.test(sub)) throw new Error("order reference must be 4-40 letters, digits, _ or -");
  const p = { v: 1, sub, plan, exp };
  if (seats != null) p.seats = Number(seats);
  return p;
}

// Seller-side only (used by tools/issue-license.mjs and tests; never needs to run in the page).
export async function signLicense(payload, privateJwk) {
  const priv = await crypto.subtle.importKey("jwk", privateJwk, { name: "ECDSA", namedCurve: "P-256" }, false,
    ["sign"]);
  const payloadPart = bytesToB64url(new TextEncoder().encode(JSON.stringify(payload)));
  const sig = await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, priv, new TextEncoder().encode(payloadPart));
  return `${payloadPart}.${bytesToB64url(sig)}`;
}

export async function sha256Hex(text) {
  const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(String(text).trim().toLowerCase()));
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
