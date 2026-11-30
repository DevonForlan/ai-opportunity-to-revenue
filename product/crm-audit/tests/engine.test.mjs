import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { parseCSV } from "../engine/csv.js";
import { mapHeader, isTrue } from "../engine/mapping.js";
import { runAudit, applyTier, fixCSV, parseDate, FREE_SAMPLE_IDS } from "../engine/audit.js";
import { verifyLicense, signLicense, sha256Hex } from "../engine/license.js";

const fixture = readFileSync(new URL("./fixtures/portal.csv", import.meta.url), "utf8");
const expected = JSON.parse(readFileSync(new URL("./fixtures/expected.json", import.meta.url), "utf8"));
const AS_OF = "2026-11-30T00:00:00Z";

test("AC1 parity: JS engine reproduces the Python reference IDs for A1-A6", () => {
  const r = runAudit(fixture, { asOf: AS_OF, pricePer1000: 10 });
  const got = Object.fromEntries(r.findings.map((f) => [f.id, f.affected_ids]));
  for (const [cid, ids] of Object.entries(expected.ids)) {
    assert.deepEqual(new Set(got[cid]), new Set(ids), `${cid} differs`);
  }
  assert.equal(r.removable_marketing_contacts, expected.removable);
  assert.deepEqual(r.not_evaluated, []);
});

test("AC2 CSV parser edge cases", () => {
  const text = '﻿Record ID,Email,Notes\r\n1,"a@b.co","line1\nline2, with comma"\r\n\r\n2,c@d.co,"say ""hi"""\n3,x@y.co,';
  const { header, records, issues } = parseCSV(text);
  assert.deepEqual(header, ["Record ID", "Email", "Notes"]);
  assert.equal(records.length, 3);
  assert.equal(records[0][2], "line1\nline2, with comma");
  assert.equal(records[1][2], 'say "hi"');
  assert.deepEqual(issues, {});
  const bad = parseCSV('a,b\n1,2,3\n4\n"unterminated');
  assert.equal(bad.issues.row_width_mismatch, 3);
  assert.equal(bad.issues.unterminated_quote, 1);
});

test("AC3 mapping by label or internal name; missing columns -> not_evaluated", () => {
  const m = mapHeader(["RECORD ID", "hs_marketable_status", " Unsubscribed  from all email ", "Favourite Colour"]);
  assert.deepEqual(Object.keys(m.fieldIndex).sort(), ["hs_email_optout", "hs_marketable_status", "id"]);
  assert.deepEqual(m.custom.map((c) => c.name), ["Favourite Colour"]);
  const r = runAudit("Record ID,Email\n1,a@b.co\n2,A@B.CO\n", { asOf: AS_OF });
  assert.deepEqual(r.evaluated, ["A3"]);  // only duplicates can be checked from these columns
  assert.ok(r.not_evaluated.includes("A1") && r.not_evaluated.includes("A2"));
  assert.equal(r.findings.find((f) => f.id === "A3").count, 2);
  assert.ok(isTrue("Marketing contact") && !isTrue("Non-marketing contact") && !isTrue("false"));
});

test("AC4 performance: 50,000 rows", () => {
  const head = fixture.split("\r\n")[0];
  const rows = [head];
  for (let i = 0; i < 50000; i++)
    rows.push(`${i},F${i},L${i},u${i}@ex${i % 97}.com,,Co ${i % 300},lead,7,Marketing contact,false,,2026-10-01 00:00,,,2024-01-01,` +
      ",".repeat(9));
  const t0 = Date.now();
  const r = runAudit(rows.join("\r\n"), { asOf: AS_OF });
  const ms = Date.now() - t0;
  console.log(`50k rows: ${ms} ms`);
  assert.equal(r.totals.contacts, 50000);
  assert.ok(ms < 5000, `took ${ms} ms`);
});

test("AC5 free tier limits IDs and blocks the fix list; license unlocks; tampered/expired rejected", async () => {
  const full = runAudit(fixture, { asOf: AS_OF });
  const free = applyTier(full, false);
  for (const f of free.findings) assert.ok(f.affected_ids.length <= FREE_SAMPLE_IDS);
  assert.ok(free.findings.some((f) => f.truncated));
  assert.throws(() => fixCSV(free), /paid plan/);
  const csv = fixCSV(applyTier(full, true));
  assert.ok(csv.startsWith("Record ID,object,issue"));

  const kp = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]);
  const pub = await crypto.subtle.exportKey("jwk", kp.publicKey);
  const priv = await crypto.subtle.exportKey("jwk", kp.privateKey);
  const sub = await sha256Hex("buyer@example.com");
  const key = await signLicense({ v: 1, sub, plan: "pro", exp: "2027-12-31" }, priv);
  const ok = await verifyLicense(key, pub, new Date("2026-12-01"));
  assert.deepEqual([ok.valid, ok.plan, ok.exp], [true, "pro", "2027-12-31"]);
  assert.equal((await verifyLicense(key, pub, new Date("2028-01-02"))).reason, "key expired");
  const [p, s] = key.split(".");
  const forged = Buffer.from(JSON.stringify({ v: 1, sub, plan: "pro", exp: "2099-12-31" })).toString("base64url");
  assert.equal((await verifyLicense(`${forged}.${s}`, pub)).valid, false);
  assert.equal((await verifyLicense(`${p}.${s.slice(0, -2)}AA`, pub)).valid, false);
  assert.equal((await verifyLicense("garbage", pub)).valid, false);
  const other = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]);
  assert.equal((await verifyLicense(key, await crypto.subtle.exportKey("jwk", other.publicKey))).valid, false);
  assert.ok(!key.includes("buyer@example.com"));
});

test("AC7 outputs contain no emails, names or phone numbers", () => {
  const r = runAudit(fixture, { asOf: AS_OF, pricePer1000: 10 });
  const text = JSON.stringify(applyTier(r, true)) + fixCSV(applyTier(r, true));
  assert.ok(!/[\w.+-]+@[\w-]+\.[\w.-]+/.test(text), "email found in output");
  assert.ok(!text.includes("First1"), "name found in output");
  assert.ok(!/\+1555\d{7}/.test(text), "phone found in output");
});

test("AC8 bad files raise friendly errors, never crash", () => {
  assert.throws(() => runAudit("", {}), /empty/);
  assert.throws(() => runAudit("Email,Name\na@b.co,x\n", { platform: "hubspot" }), /Record ID/);
  assert.equal(runAudit("Email,Name\na@b.co,x\n", {}).platform, "generic"); // no Record ID -> generic adapter
  const onlyHeader = runAudit("Record ID,Email\n", { asOf: AS_OF });
  assert.equal(onlyHeader.totals.contacts, 0);
  assert.equal(onlyHeader.health_score, null); // no contacts -> no score (QA #11)
  const binaryish = runAudit("Record ID,Email\n\u0000\u0001,ÿ\n1,\"x\n", { asOf: AS_OF });
  assert.ok(binaryish.totals.contacts >= 1);
  const dupIds = runAudit("Record ID,Email\n1,a@b.co\n1,c@d.co\n", { asOf: AS_OF });
  assert.equal(dupIds.data_issues.duplicate_record_id_skipped, 1);
});

test("AC9 savings uses only the entered price and states when it applies", () => {
  const r = runAudit(fixture, { asOf: AS_OF, pricePer1000: 12.5 });
  assert.equal(r.savings.linear_estimate, Math.round(expected.removable / 1000 * 12.5 * 100) / 100);
  const s = r.savings; // tier-aware: only whole 1,000-contact blocks are saved
  assert.equal(s.tier_now, Math.ceil(s.billable_contacts / 1000) * 1000);
  assert.equal(s.tier_after, Math.max(1, Math.ceil((s.billable_contacts - expected.removable) / 1000)) * 1000);
  assert.equal(s.estimated_monthly_saving, (s.tier_now - s.tier_after) / 1000 * 12.5);
  assert.match(r.savings.note, /next marketing-contact update/);
  assert.match(r.savings.note, /renewal/);
  assert.equal(runAudit(fixture, { asOf: AS_OF }).savings, null);
});

test("fix CSV neutralises spreadsheet formulas coming from user-controlled header names", () => {
  const csv = 'Record ID,"=HYPERLINK(""http://x"")",@cmd\n1,,\n2,,\n';
  const out = fixCSV(applyTier(runAudit(csv, { asOf: AS_OF }), true));
  assert.ok(out.includes(`"'=HYPERLINK(""http://x"")"`), out);
  assert.ok(out.includes("'@cmd"));
  assert.ok(!/(^|,)=/m.test(out));
});

test("dates: formats accepted and rejected", () => {
  assert.equal(parseDate("2026-01-02").toISOString(), "2026-01-02T00:00:00.000Z");
  assert.equal(parseDate("2026-01-02 13:45").toISOString(), "2026-01-02T13:45:00.000Z");
  assert.equal(parseDate("2026-01-02T13:45:00.000Z").toISOString(), "2026-01-02T13:45:00.000Z");
  assert.equal(parseDate("2026-01-02T08:00:00+08:00").toISOString(), "2026-01-02T00:00:00.000Z");
  assert.equal(parseDate("1767312000000").toISOString(), "2026-01-02T00:00:00.000Z");
  for (const bad of ["not-a-date", "2026-02-31", "01/02/2026", "2026-13-01"]) assert.equal(parseDate(bad), null, bad);
});
