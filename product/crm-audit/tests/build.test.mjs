import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, writeFileSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { build } from "../build.mjs";

const fixture = readFileSync(new URL("./fixtures/portal.csv", import.meta.url), "utf8");

async function tmpKeys() {
  const kp = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]);
  const dir = mkdtempSync(join(tmpdir(), "crm-audit-"));
  const pub = join(dir, "public.jwk.json"), priv = join(dir, "private.jwk.json");
  writeFileSync(pub, JSON.stringify(await crypto.subtle.exportKey("jwk", kp.publicKey)));
  writeFileSync(priv, JSON.stringify(await crypto.subtle.exportKey("jwk", kp.privateKey)));
  return { dir, pub, priv };
}

test("AC6 built page is self-contained: no network APIs, no external scripts/URLs, no storage", async () => {
  const { dir, pub } = await tmpKeys();
  const { out, licensing } = build({ publicKeyPath: pub, out: join(dir, "page.html") });
  assert.equal(licensing, true);
  const html = readFileSync(out, "utf8");
  for (const banned of ["fetch(", "XMLHttpRequest", "WebSocket", "sendBeacon", "<script src", "localStorage",
    "sessionStorage", "indexedDB", "import(", "http://", "https://"]) {
    assert.ok(!html.includes(banned), `found ${banned}`);
  }
  assert.match(html, /connect-src 'none'/);
  assert.ok(!html.includes('"d":'), "private key material leaked into the page");
  assert.match(html, /const SELF_TEST = null;/, "normal builds must not carry self-test data");
});

test("build refuses a private key", async () => {
  const { dir, priv } = await tmpKeys();
  assert.throws(() => build({ publicKeyPath: priv, out: join(dir, "x.html") }), /PRIVATE key/);
});

// The UI is tested in real browsers (Chrome, Edge, Firefox, WebKit) by tests/e2e/e2e.test.mjs (npm run test:e2e).

test("CSP allows only the inline script by hash, and blocks base/forms/network", async () => {
  const { dir, pub } = await tmpKeys();
  const html = readFileSync(build({ publicKeyPath: pub, out: join(dir, "p.html") }).out, "utf8");
  const csp = html.match(/Content-Security-Policy" content="([^"]+)"/)[1];
  assert.match(csp, /script-src 'sha256-[A-Za-z0-9+\/=]+'/);
  assert.ok(!/script-src[^;]*unsafe-inline/.test(csp), "scripts must not use unsafe-inline");
  for (const d of ["default-src 'none'", "connect-src 'none'", "form-action 'none'", "base-uri 'none'"]) assert.ok(csp.includes(d), d);
  const body = html.slice(html.lastIndexOf("<script>") + 8, html.lastIndexOf("</script>"));
  const { createHash } = await import("node:crypto");
  assert.ok(csp.includes(createHash("sha256").update(body, "utf8").digest("base64")), "hash matches the script");
  // Regression (Phase 4): a CRLF source file made the browser's hash differ and blocked the app entirely.
  assert.ok(!/\r/.test(body), "script must be LF-only (browsers normalise CR before hashing)");
});
