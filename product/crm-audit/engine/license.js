// Offline license keys: "<base64url(JSON payload)>.<base64url(ECDSA P-256 / SHA-256 signature, IEEE P1363)>".
// Payload: {v:1, sub:<sha256 hex of buyer email>, plan:"pro", exp:"YYYY-MM-DD"}. Only the PUBLIC key ships
// in the page. Note: client-side gating can be bypassed by editing the page; accepted for v0.1 (see PRD).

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
    if (payload.exp && new Date(payload.exp + "T23:59:59Z") < now) return { valid: false, reason: "key expired" };
    return { valid: true, plan: payload.plan, exp: payload.exp || null };
  } catch (err) {
    return { valid: false, reason: "invalid key" };
  }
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
