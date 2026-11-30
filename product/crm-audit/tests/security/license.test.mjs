// SEC: offline license (ECDSA P-256). Two groups:
//  - DEFECT tests: should pass once fixed; they FAIL today.
//  - POC (accepted risk) tests: document bypasses that are inherent to client-side gating. They PASS while the
//    bypass works; if a future change closes one, update the test and the review doc (05_SECURITY_REVIEW.md).
import { test } from "node:test";
import assert from "node:assert/strict";
import { verifyLicense, signLicense, sha256Hex, newLicensePayload } from "../../engine/license.js";
import { read } from "./_helpers.mjs";
import { runAudit, applyTier, fixCSV, FREE_SAMPLE_IDS } from "../../engine/audit.js";
import { tmpKeys, buildHtml, scriptOf, fixture } from "./_helpers.mjs";

const b64urlJson = (part) => JSON.parse(Buffer.from(part, "base64url").toString("utf8"));

test("baseline: tampered payload, foreign key, wrong version and garbage are rejected", async () => {
  const { pubJwk, privJwk } = await tmpKeys();
  const other = await tmpKeys();
  const key = await signLicense({ v: 1, sub: "x", plan: "pro", exp: "2099-12-31" }, privJwk);
  assert.equal((await verifyLicense(key, pubJwk)).valid, true);
  const [p, s] = key.split(".");
  const forged = Buffer.from(JSON.stringify({ v: 1, sub: "x", plan: "agency", exp: "2099-12-31" })).toString("base64url");
  assert.equal((await verifyLicense(`${forged}.${s}`, pubJwk)).valid, false);
  assert.equal((await verifyLicense(await signLicense({ v: 1, plan: "pro" }, other.privJwk), pubJwk)).valid, false);
  assert.equal((await verifyLicense(await signLicense({ v: 2, plan: "pro" }, privJwk), pubJwk)).valid, false);
  for (const junk of ["", ".", "a.b", `${p}.`, `.${s}`, `${p}.${s}.x`, "x".repeat(100000)])
    assert.equal((await verifyLicense(junk, pubJwk)).valid, false, junk.slice(0, 20));
  assert.equal((await verifyLicense(key, null)).valid, false);
});

// DEFECT (low, privacy): sub = unsalted SHA-256(email). Anyone holding a (leaked/shared) key can confirm a guessed
// buyer email offline, so the key carries pseudonymous personal data. Fix: random order/buyer ID, or
// HMAC-SHA256(seller_secret, email) kept seller-side.
// Phase 4 fix: keys are issued with newLicensePayload() (random order reference); the issuing tool no longer takes
// an email. The test now exercises the seller-side issuing path instead of hand-building an email-hash payload.
test("license key does not let a holder confirm the buyer's email offline", async () => {
  const { privJwk } = await tmpKeys();
  const key = await signLicense(newLicensePayload({ plan: "pro" }), privJwk);
  const { sub } = b64urlJson(key.split(".")[0]);
  assert.match(sub, /^ord_[a-z2-9]{8}$/);
  assert.notEqual(sub, await sha256Hex("buyer@example.com"));
  const tool = read("tools/issue-license.mjs");
  assert.ok(!/sha256Hex|email/i.test(tool.replace(/never the buyer's email/i, "")), "issuing tool still handles an email");
});

// DEFECT (low): an exp that is not a valid date makes `new Date(...) < now` false -> the key never expires.
// Only the seller can sign, so this is fail-open hardening, not a forgery.
test("malformed exp is rejected (fail closed), not treated as 'never expires'", async () => {
  const { pubJwk, privJwk } = await tmpKeys();
  for (const exp of ["not-a-date", "2026-13-45", "9999"]) {
    const key = await signLicense({ v: 1, sub: "x", plan: "pro", exp }, privJwk);
    assert.equal((await verifyLicense(key, pubJwk, new Date("2030-01-01"))).valid, false, `exp=${exp} accepted`);
  }
});

// ---------------- POC (accepted risk) ----------------

// Phase 4: recipe updated to the v0.2 UI. Editing the script now also invalidates the CSP sha256 (the browser
// refuses to run it), so the attacker must edit the CSP too — a slightly higher bar, still trivially bypassable.
test("POC accepted risk: editing the saved HTML unlocks the paid tier without a key", async () => {
  const { html } = await buildHtml();
  const patched = html.replace("ui.license = res.valid ? res : null;", "ui.license = { valid: true };");
  assert.notEqual(patched, html, "pattern not found (bypass recipe changed)");
  new Function(scriptOf(patched)); // still valid JavaScript
  const { createHash } = await import("node:crypto");
  assert.ok(!patched.includes(createHash("sha256").update(scriptOf(patched), "utf8").digest("base64")),
    "edited script no longer matches the CSP hash (attacker must also remove the CSP)");
  const r = applyTier(runAudit(fixture, { asOf: "2026-11-30" }), { valid: true });
  assert.equal(r.tier, "licensed");
  assert.ok(fixCSV(r).length > 100);
});

test("POC accepted risk: swapping the embedded public key lets an attacker mint their own keys", async () => {
  const { html, pubJwk } = await buildHtml();
  const attacker = await tmpKeys();
  const embedded = JSON.stringify({ kty: pubJwk.kty, crv: pubJwk.crv, x: pubJwk.x, y: pubJwk.y });
  assert.ok(html.includes(`const PUBLIC_KEY_JWK = ${embedded};`));
  const ownKey = await signLicense({ v: 1, sub: "attacker", plan: "pro", exp: "2099-12-31" }, attacker.privJwk);
  assert.equal((await verifyLicense(ownKey, attacker.pubJwk)).valid, true);
});

// Phase 4 MITIGATION (was: "the page shows nothing that identifies the buyer"): licensed outputs now carry the
// order reference (JSON report license_ref, printed report footer), so a shared key is traceable. Keys still work
// for anyone (no device/portal binding) — that part remains an accepted risk.
test("POC accepted risk (mitigated): one key works for anyone, but licensed reports carry the order reference", async () => {
  const { pubJwk, privJwk } = await tmpKeys();
  const key = await signLicense(newLicensePayload({ plan: "pro" }), privJwk);
  const lic = await verifyLicense(key, pubJwk);
  assert.equal(lic.valid, true);
  const r = applyTier(runAudit(fixture, { asOf: "2026-11-30" }), lic);
  assert.equal(r.license_ref, b64urlJson(key.split(".")[0]).sub);
  assert.ok(JSON.stringify(r).includes(r.license_ref));
});

test("POC accepted risk: expiry is checked against the local clock (rollback keeps an expired key alive)", async () => {
  const { pubJwk, privJwk } = await tmpKeys();
  const key = await signLicense({ v: 1, sub: "x", plan: "pro", exp: "2026-01-31" }, privJwk);
  assert.equal((await verifyLicense(key, pubJwk, new Date("2026-11-30"))).valid, false);
  assert.equal((await verifyLicense(key, pubJwk, new Date("2026-01-15"))).valid, true);
});

test("POC accepted risk: splitting the CSV into small chunks reveals every per-record ID in the free tier", () => {
  const full = applyTier(runAudit(fixture, { asOf: "2026-11-30" }), true);
  const lines = fixture.replace(/\r\n/g, "\n").trimEnd().split("\n");
  const [header, ...rows] = lines; // fixture has no embedded newlines in quoted fields
  const seen = {};
  for (let i = 0; i < rows.length; i += FREE_SAMPLE_IDS) {
    const r = applyTier(runAudit([header, ...rows.slice(i, i + FREE_SAMPLE_IDS)].join("\n"), { asOf: "2026-11-30" }), false);
    for (const f of r.findings) for (const id of f.affected_ids) (seen[f.id] ||= new Set()).add(id);
  }
  for (const id of ["A1", "A2", "A4", "A5"]) {
    const want = full.findings.find((f) => f.id === id).affected_ids;
    assert.ok(want.length > FREE_SAMPLE_IDS, `${id} too small to demonstrate`);
    assert.deepEqual([...seen[id]].sort(), [...want].sort(), `${id}: free chunks did not reveal the full list`);
  }
});

test("POC info: ECDSA signatures are malleable (r, n-s) -> revocation lists must key on the payload, not the key string", async () => {
  const { pubJwk, privJwk } = await tmpKeys();
  const key = await signLicense({ v: 1, sub: "x", plan: "pro", exp: "2099-12-31" }, privJwk);
  const [p, s] = key.split(".");
  const sig = Buffer.from(s, "base64url");
  const n = BigInt("0xffffffff00000000ffffffffffffffffbce6faada7179e84f3b9cac2fc632551"); // P-256 group order
  const s2 = (n - BigInt("0x" + sig.subarray(32).toString("hex"))).toString(16).padStart(64, "0");
  const twin = `${p}.${Buffer.concat([sig.subarray(0, 32), Buffer.from(s2, "hex")]).toString("base64url")}`;
  assert.notEqual(twin, key);
  assert.equal((await verifyLicense(twin, pubJwk)).valid, true);
});
