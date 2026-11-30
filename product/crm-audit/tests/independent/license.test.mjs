// License verification — held-out tests from the spec (F7, AC5): offline ECDSA keys;
// tampered or expired keys always rejected; verifyLicense must never throw.
import { test, before } from "node:test";
import assert from "node:assert/strict";
import { verifyLicense, signLicense, sha256Hex } from "../../engine/license.js";

let pub, priv, otherPub, otherPriv, sub, good;
const NOW = new Date("2026-12-01T00:00:00Z");
const b64u = (o) => Buffer.from(typeof o === "string" ? o : JSON.stringify(o)).toString("base64url");

before(async () => {
  const kp = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]);
  pub = await crypto.subtle.exportKey("jwk", kp.publicKey);
  priv = await crypto.subtle.exportKey("jwk", kp.privateKey);
  const kp2 = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]);
  otherPub = await crypto.subtle.exportKey("jwk", kp2.publicKey);
  otherPriv = await crypto.subtle.exportKey("jwk", kp2.privateKey);
  sub = await sha256Hex("qa.buyer@example.com");
  good = await signLicense({ v: 1, sub, plan: "pro", exp: "2027-12-31" }, priv);
});

async function rejects(key, pk = pub, now = NOW) {
  let res;
  try { res = await verifyLicense(key, pk, now); } catch (e) { assert.fail(`verifyLicense threw: ${e?.message}`); }
  assert.equal(res?.valid, false, `accepted: ${JSON.stringify(res)}`);
  return res;
}

test("MUST: valid key accepted", async () => {
  assert.equal((await verifyLicense(good, pub, NOW)).valid, true);
});

test("MUST: tampered payload (plan upgraded) rejected", async () => {
  const [, s] = good.split(".");
  await rejects(`${b64u({ v: 1, sub, plan: "agency", exp: "2027-12-31" })}.${s}`);
});

test("MUST: tampered payload (one char flipped) rejected", async () => {
  const [p, s] = good.split(".");
  const flipped = p.slice(0, 5) + (p[5] === "A" ? "B" : "A") + p.slice(6);
  await rejects(`${flipped}.${s}`);
});

test("MUST: signature swapped from another valid key rejected", async () => {
  const other = await signLicense({ v: 1, sub, plan: "pro", exp: "2099-12-31" }, priv);
  await rejects(`${good.split(".")[0]}.${other.split(".")[1]}`);
});

test("MUST: key signed by a different private key rejected", async () => {
  await rejects(await signLicense({ v: 1, sub, plan: "pro", exp: "2099-12-31" }, otherPriv));
});

test("MUST: valid key checked against wrong public key rejected", async () => {
  await rejects(good, otherPub);
});

test("MUST: expired key rejected", async () => {
  await rejects(good, pub, new Date("2028-01-02T00:00:00Z"));
});

test("SHOULD: key valid through the whole expiry day (inclusive)", async () => {
  const res = await verifyLicense(good, pub, new Date("2027-12-31T20:00:00Z"));
  assert.equal(res.valid, true, JSON.stringify(res));
});

test("MUST: signed key with no exp is rejected (no perpetual keys by omission)", async () => {
  await rejects(await signLicense({ v: 1, sub, plan: "pro" }, priv));
});

test("MUST: signed key with unparsable exp is rejected", async () => {
  await rejects(await signLicense({ v: 1, sub, plan: "pro", exp: "someday" }, priv));
  await rejects(await signLicense({ v: 1, sub, plan: "pro", exp: "2027-13-45" }, priv));
});

test("SHOULD: wrong version v rejected", async () => {
  await rejects(await signLicense({ v: 2, sub, plan: "pro", exp: "2027-12-31" }, priv));
  await rejects(await signLicense({ v: "1", sub, plan: "pro", exp: "2027-12-31" }, priv));
});

test("SHOULD: missing / empty plan rejected", async () => {
  await rejects(await signLicense({ v: 1, sub, exp: "2027-12-31" }, priv));
  await rejects(await signLicense({ v: 1, sub, plan: "", exp: "2027-12-31" }, priv));
});

test("SHOULD: leading/trailing whitespace and newline (copy-paste) is tolerated", async () => {
  const res = await verifyLicense(`  ${good}\n`, pub, NOW);
  assert.equal(res.valid, true, JSON.stringify(res));
});

test("MUST: extra dots / extra segments rejected", async () => {
  await rejects(`${good}.`);
  await rejects(`${good}.AAAA`);
  await rejects(`.${good}`);
  await rejects(good.replace(".", ".."));
});

test("MUST: non-base64 characters rejected without throwing", async () => {
  await rejects("!!!$$$.%%%^^^");
  await rejects(`${good.split(".")[0]}.@@@@`);
  await rejects("ü✓.漢字");
});

test("MUST: very long key (2 MB) rejected quickly without throwing", async () => {
  const t0 = Date.now();
  await rejects("A".repeat(1 << 20) + "." + "B".repeat(1 << 20));
  assert.ok(Date.now() - t0 < 3000);
});

test("MUST: empty / null / undefined / non-string keys rejected without throwing", async () => {
  for (const k of ["", ".", null, undefined, 123, {}]) await rejects(k);
});

test("MUST: payload that is valid base64 but not JSON rejected", async () => {
  await rejects(`${b64u("not json")}.${good.split(".")[1]}`);
});

test("MUST: missing / malformed public key => reject, not throw", async () => {
  // call directly: passing undefined through rejects() would hit its default parameter
  for (const pk of [null, undefined, {}, { kty: "EC" }, { kty: "EC", crv: "P-256", x: "AA", y: "AA" }]) {
    let res;
    try { res = await verifyLicense(good, pk, NOW); } catch (e) { assert.fail(`threw for ${JSON.stringify(pk)}: ${e?.message}`); }
    assert.equal(res?.valid, false, JSON.stringify(pk));
  }
});

test("MUST: key does not contain the buyer email in clear", () => {
  assert.ok(!good.includes("qa.buyer") && !Buffer.from(good.split(".")[0], "base64url").toString().includes("qa.buyer"));
});
