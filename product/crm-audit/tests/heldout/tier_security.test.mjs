// Held-out: free/paid boundary, fixCSV refusal in free tier, formula injection in outputs, no PII in outputs.
import { test } from "node:test";
import { runAudit, prepare, audit, applyTier, fixCSV, actionFiles } from "../../engine/audit.js";
import * as lic from "../../engine/license.js";
import { assert, AS_OF, F, sorted, toText, parseCsvCells, allStrings, buildHubspotMain, buildHsBulk, makePaidLicense } from "./helpers.mjs";

const main = buildHubspotMain();
const res = await runAudit(main.text, { asOf: AS_OF, price: 50, blockSize: 1000 });
const free = applyTier(res, null);
const { license, alg } = await makePaidLicense(lic);

// 30 A1 contacts with distinctive IDs that appear in no other finding
const big = buildHsBulk({ marketing: 200, unsub: 30, idBase: 7770000 });
const bigRes = await runAudit(big, { asOf: AS_OF });
const bigFree = applyTier(bigRes, null);
const BIG_A1 = Array.from({ length: 30 }, (_, i) => String(7770000 + i));

test("MUST: free tier keeps every count but at most 10 IDs per check", () => {
  for (const f of free.findings) {
    const raw = F(res, f.id);
    assert.equal(f.count, raw.count, `${f.id} count changed`);
    assert.ok((f.affected_ids ?? []).length <= 10, `${f.id} has ${(f.affected_ids ?? []).length} ids in free tier`);
  }
  assert.equal(free.removable_marketing_contacts, res.removable_marketing_contacts);
});

test("MUST: free tier does not leak more than 10 of a check's IDs anywhere in the result", () => {
  assert.equal(F(bigFree, "A1").count, 30);
  const json = JSON.stringify(bigFree);
  const leaked = BIG_A1.filter((id) => json.includes(id));
  assert.ok(leaked.length <= 10, `${leaked.length} of 30 A1 ids present in free result`);
});

test("SHOULD: free tier limits A3 group members too (≤10 IDs exposed)", () => {
  const ids = new Set();
  for (const g of F(free, "A3")?.groups ?? []) for (const x of (Array.isArray(g) ? g : (g.ids ?? g.members ?? []))) ids.add(String(x?.id ?? x));
  for (const x of F(free, "A3")?.affected_ids ?? []) ids.add(String(x));
  assert.ok(ids.size <= 10, `${ids.size} A3 ids exposed`);
});

test("MUST: fixCSV refuses a free-tier result", () => {
  let out; let threw = false;
  try { out = fixCSV(bigFree); } catch (e) { threw = true; assert.ok(e instanceof Error); }
  if (!threw) {
    const s = typeof out === "string" ? out : JSON.stringify(out ?? "");
    const leaked = BIG_A1.filter((id) => s.includes(id));
    assert.ok(out == null || out === "" || out === false || leaked.length === 0, `fixCSV returned data in free tier: ${s.slice(0, 200)}`);
  }
});

test("SHOULD: a valid license (signLicense/verifyLicense round trip) unlocks every ID", () => {
  assert.ok(license, "could not create a license via newLicensePayload/signLicense/verifyLicense with Ed25519 or ECDSA P-256");
  const paid = applyTier(bigRes, license);
  assert.deepEqual(sorted(F(paid, "A1").affected_ids), BIG_A1);
});

function paidOf(r) { return license ? applyTier(r, license) : r; }

test("MUST: paid fix CSV lists every A1 record ID with its check", () => {
  const out = fixCSV(paidOf(bigRes));
  assert.equal(typeof out, "string");
  for (const id of BIG_A1) assert.ok(out.includes(id), `fix CSV missing ${id}`);
  assert.ok(/A1/.test(out));
});

test("MUST: HubSpot raw JSON result contains no emails or names", () => {
  const json = JSON.stringify(res);
  for (const e of main.expect.emails) assert.ok(!json.toLowerCase().includes(e.toLowerCase()), `email ${e} in JSON`);
  for (const n of main.expect.names) assert.ok(!json.includes(n), `name ${n} in JSON`);
  assert.ok(!/@example\.(com|org|net)/i.test(json));
});

test("MUST: HubSpot fix CSV contains no emails or names", () => {
  const out = fixCSV(paidOf(res));
  assert.equal(typeof out, "string");
  assert.ok(!/@example\.(com|org|net)|@gmail\.com/i.test(out));
  for (const n of main.expect.names) assert.ok(!out.includes(n), `name ${n} in fix CSV`);
});

test("SHOULD: HubSpot action files carry record IDs, not emails/names", () => {
  const ds = prepare(main.text, { asOf: AS_OF });
  const r = audit(ds, { asOf: AS_OF });
  const files = actionFiles(paidOf(r), ds);
  const s = allStrings(files).join("\n");
  for (const id of main.expect.A1) assert.ok(s.includes(id), `action files missing ${id}`);
  assert.ok(!/@example\.(com|org|net)|@gmail\.com/i.test(s), "email in HubSpot action files");
});

// ---------- formula injection ----------
const INJ = ["=HYPERLINK(\"http://example.invalid\",\"x\")", "+1+1", "-2+3", "@SUM(A1:A2)", "\t=1+1", "=cmd|' /C calc'!A0"];
function injectionText() {
  const H = ["Contact ID", "First Name", "Last Name", "Account Name", "Email", "Email Opt Out", "Contact Owner", "Lead Status", "Created Date", "Last Activity"];
  const rows = INJ.map((v, i) => ({ "Contact ID": v, "First Name": "=1+2", "Last Name": "@x", "Account Name": "+Corp", Email: `inj${i}@example.com`,
    "Email Opt Out": "true", "Contact Owner": "", "Lead Status": "", "Created Date": "2020-01-01", "Last Activity": "2020-01-01" }));
  rows.push({ "Contact ID": "SAFE-1", "First Name": "Safe", "Last Name": "Row", "Account Name": "Safe Example", Email: "safe@example.com", "Email Opt Out": "false",
    "Contact Owner": "Owner", "Lead Status": "Open", "Created Date": "2024-01-01", "Last Activity": "2026-11-01" });
  return toText(H, rows);
}
const dangerous = (c) => /^[=+\-@\t\r]/.test(c);

test("MUST: fix CSV neutralises formula-like cells", async () => {
  const r = await runAudit(injectionText(), { asOf: AS_OF, platform: "generic" });
  assert.equal(F(r, "A1").count, INJ.length);
  const out = fixCSV(paidOf(r));
  const bad = parseCsvCells(out).flat().filter(dangerous);
  assert.deepEqual(bad, []);
});

test("MUST: action files neutralise formula-like cells", async () => {
  const ds = prepare(injectionText(), { asOf: AS_OF, platform: "generic" });
  const r = audit(ds, { asOf: AS_OF, platform: "generic" });
  const files = actionFiles(paidOf(r), ds);
  const csvs = allStrings(files).filter((s) => s.includes("\n") || s.includes(","));
  assert.ok(csvs.length > 0, "no CSV text found in actionFiles output");
  const bad = csvs.flatMap((s) => parseCsvCells(s).flat()).filter(dangerous);
  assert.deepEqual(bad, []);
});

test(`INFO: license helper used ${alg ?? "none"}`, () => { assert.ok(true); });
