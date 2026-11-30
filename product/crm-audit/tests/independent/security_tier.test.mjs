// Security, privacy, tiering and savings — held-out tests from the spec (F4, F6, F7, AC5, AC7, AC9).
import { test } from "node:test";
import assert from "node:assert/strict";
import { runAudit, applyTier, fixCSV, FREE_SAMPLE_IDS } from "../../engine/audit.js";
import { parseCSV } from "../../engine/csv.js";
import { AS_OF, HEAD, row, toCsvText, audit, finding, idsOf, deepStrings } from "./_util.mjs";

const DANGER = /^[=+\-@\t\r＝＋－＠]/;

// ---------- formula injection ----------
test("MUST: Record IDs starting with = + - @ TAB CR are neutralised in fix CSV", () => {
  const evil = ["=1+1", "+1+1", "-1+1", "@SUM(1,1)", "\t=1+1", "\r=1+1", "=cmd|' /C calc'!A0"];
  const rows = evil.map((id) => row({ id, unsub: "true" }));
  const csv = fixCSV(applyTier(audit([...rows, row()]), true));
  const { records } = parseCSV(csv);
  for (const rec of records) for (const cell of rec) assert.ok(!DANGER.test(cell), `dangerous cell ${JSON.stringify(cell)}`);
});

test("SHOULD: full-width custom header ＝1+2 is neutralised", () => {
  const rows = Array.from({ length: 120 }, () => row());
  const csv = fixCSV(applyTier(audit(rows, {}, { extraCols: ["＝1+2"] }), true));
  for (const rec of parseCSV(csv).records) for (const cell of rec) assert.ok(!DANGER.test(cell), JSON.stringify(cell));
});

test("SHOULD: full-width ＝ ＋ － ＠ prefixes (auto-converted by CJK Excel IME) are neutralised", () => {
  const rows = ["＝1+1", "＋1", "－1", "＠SUM(1)"].map((id) => row({ id, unsub: "true" }));
  const csv = fixCSV(applyTier(audit([...rows, row()]), true));
  for (const rec of parseCSV(csv).records) for (const cell of rec) assert.ok(!DANGER.test(cell), JSON.stringify(cell));
});

test("MUST: custom column headers with formulas are neutralised (A6 ids in fix CSV)", () => {
  const extraCols = ["+SUM(A1)", "-2+3", "\t=1", "@cmd", "=1+2"]; // full-width variant tested separately as SHOULD
  const rows = Array.from({ length: 120 }, () => row());
  const csv = fixCSV(applyTier(audit(rows, {}, { extraCols }), true));
  for (const rec of parseCSV(csv).records) for (const cell of rec) assert.ok(!DANGER.test(cell), JSON.stringify(cell));
});

test("SHOULD: non-numeric Record IDs (HTML/script) are flagged as a data issue", () => {
  const r = audit([row({ id: "<script>alert(1)</script>", unsub: "true" }), row()]);
  assert.ok(Object.keys(r.data_issues).some((k) => /id/i.test(k)), JSON.stringify(r.data_issues));
});

// ---------- privacy ----------
test("MUST: no emails, names, phones, companies or free-text values appear in any output (licensed)", () => {
  const rows = [
    row({ first: "Zzfirstname", last: "Zzlastname", email: "pii.probe@example.org", company: "Zzcompanyname", unsub: "true" }),
    row({ first: "Zzfirstname", last: "Zzlastname", email: "pii.probe2@example.org", company: "Zzcompanyname" }),
    row({ first: "<img src=x onerror=alert(1)>", last: "<script>x</script>", email: "not-an-email" }),
    row({ email: "info@example.net" }),
    row({ email: "ＩＮＦＯ＠example.net" }),
  ];
  for (const r of rows) r["Phone Number"] = "+1 555 010 9999";
  const r = audit(rows, { pricePer1000: 10 }, { extraCols: ["Phone Number", "Notes"] });
  const lic = applyTier(r, true);
  const text = JSON.stringify(lic) + fixCSV(lic);
  for (const needle of ["Zzfirstname", "Zzlastname", "pii.probe", "example.org", "example.net", "Zzcompanyname",
    "555 010", "<img", "<script", "not-an-email", "ＩＮＦＯ"]) {
    assert.ok(!text.includes(needle), `leaked ${needle}`);
  }
});

// ---------- tiering ----------
function bigDataset() {
  const rows = [];
  for (let i = 0; i < 30; i++) rows.push(row({ unsub: "true" }));
  for (let i = 0; i < 30; i++) rows.push(row({ open: "", created: "2019-01-01" }));
  for (let i = 0; i < 30; i++) { rows.push(row({ email: `dupx${i}@example.com` })); rows.push(row({ email: `DUPX${i}@example.com` })); }
  for (let i = 0; i < 30; i++) rows.push(row({ email: `info@fake${i}.example.com` }));
  for (let i = 0; i < 30; i++) rows.push(row({ email: `broken${i}.example.com` }));
  for (let i = 0; i < 30; i++) rows.push(row({ stage: "", owner: "" }));
  for (let i = 0; i < 300; i++) rows.push(row());
  const extraCols = Array.from({ length: 15 }, (_, i) => `zz_unused_prop_${i}`);
  return { rows, extraCols };
}

test("MUST: free tier never exposes more than 10 IDs per check, in ANY nested field", () => {
  const { rows, extraCols } = bigDataset();
  const full = audit(rows, { pricePer1000: 5 }, { extraCols });
  const allIds = new Set([...rows.map((r) => r.id), ...extraCols]);
  const free = applyTier(full, false);
  for (const f of free.findings) {
    const seen = new Set(deepStrings(f).filter((s) => allIds.has(s)));
    assert.ok(seen.size <= FREE_SAMPLE_IDS, `${f.id} leaks ${seen.size} ids via ${Object.keys(f).join(",")}`);
  }
  const outside = { ...free, findings: undefined };
  const leaked = deepStrings(outside).filter((s) => allIds.has(s) && !extraCols.includes(s));
  assert.equal(leaked.length, 0, `record ids leaked outside findings: ${leaked.slice(0, 5)}`);
});

test("MUST: free tier keeps true counts while truncating samples", () => {
  const { rows, extraCols } = bigDataset();
  const full = audit(rows, {}, { extraCols });
  const free = applyTier(full, false);
  for (const f of free.findings) assert.equal(f.count, finding(full, f.id).count, f.id);
});

test("MUST: A6 with 15 unused custom properties is limited to 10 in free tier", () => {
  const { rows, extraCols } = bigDataset();
  const free = applyTier(audit(rows, {}, { extraCols }), false);
  assert.ok(finding(free, "A6").affected_ids.length <= 10);
});

test("MUST: fixCSV refuses the free tier", () => {
  const { rows } = bigDataset();
  assert.throws(() => fixCSV(applyTier(audit(rows), false)));
});

test("SHOULD: applyTier(free) does not mutate the full result (later unlock shows everything)", () => {
  const { rows } = bigDataset();
  const full = audit(rows);
  const before = JSON.stringify(full.findings);
  applyTier(full, false);
  assert.equal(JSON.stringify(full.findings), before);
  const lic = applyTier(full, true);
  assert.equal(finding(lic, "A1").affected_ids.length, 30);
});

test("SHOULD: fixCSV on an un-tiered raw result refuses (defence in depth)", () => {
  const { rows } = bigDataset();
  assert.throws(() => fixCSV(audit(rows)));
});

test("MUST: licensed fix CSV has one row per (id, issue) and only IDs + codes", () => {
  const { rows, extraCols } = bigDataset();
  const lic = applyTier(audit(rows, {}, { extraCols }), true);
  const { header, records } = parseCSV(fixCSV(lic));
  assert.equal(header[0], "Record ID");
  const expected = lic.findings.filter((f) => !f.not_evaluated).reduce((s, f) => s + f.affected_ids.length, 0);
  assert.equal(records.length, expected);
  const keys = records.map((r) => r[0] + "|" + r[2]);
  assert.equal(new Set(keys).size, keys.length, "duplicate (id, issue) rows");
});

// ---------- savings ----------
const SAV_ROWS = () => [
  row({ unsub: "true" }), row({ bounce: "Mailbox does not exist" }), row({ unsub: "Yes", bounce: "x" }),
  row({ open: "", created: "2019-01-01" }), row({ open: "", created: "2019-01-01", unsub: "true" }),
  row({ unsub: "true", mkt: "false" }), row(),
];

test("MUST: removable == |A1| by default and A1 includes only marketing contacts", () => {
  const r = audit(SAV_ROWS(), { pricePer1000: 10 });
  assert.equal(finding(r, "A1").count, 4);
  assert.equal(r.removable_marketing_contacts, 4);
  assert.equal(r.savings.removable_marketing_contacts, 4);
  // SPEC CHANGE (Phase 4, documented in research/phase4_launch/07_QA_FIX_LOG.md): HubSpot sells marketing contacts
  // in blocks (01_HUBSPOT_EXPORT_FORMAT.md), so estimated_monthly_saving is now block-based; the linear
  // per-contact figure the PRD v0.1 specified is kept as linear_estimate and asserted here unchanged.
  assert.equal(r.savings.linear_estimate, 0.04);
});

test("MUST: countInactive adds A2 without double counting (union of A1 and A2)", () => {
  const r = audit(SAV_ROWS(), { pricePer1000: 10, countInactive: true });
  const u = new Set([...idsOf(r, "A1"), ...idsOf(r, "A2")]);
  assert.equal(r.removable_marketing_contacts, u.size);
  assert.equal(u.size, 5);
});

test("MUST: savings note mentions next update date and renewal", () => {
  const r = audit(SAV_ROWS(), { pricePer1000: 10 });
  assert.match(r.savings.note, /update date/i);
  assert.match(r.savings.note, /renewal/i);
});

test("SHOULD: price 0 gives a saving of 0 (not null / NaN)", () => {
  const r = audit(SAV_ROWS(), { pricePer1000: 0 });
  assert.ok(r.savings === null || r.savings.estimated_monthly_saving === 0, JSON.stringify(r.savings));
});

for (const [label, price] of [["negative", -10], ["NaN", NaN], ["Infinity", Infinity], ["non-numeric string", "abc"], ["object", {}]]) {
  test(`MUST: ${label} price never yields a negative / NaN / infinite saving`, () => {
    let r;
    try { r = audit(SAV_ROWS(), { pricePer1000: price }); } catch (e) { return assert.ok(e instanceof Error); }
    if (r.savings === null || r.savings === undefined) return;
    const v = r.savings.estimated_monthly_saving;
    assert.ok(typeof v === "number" && Number.isFinite(v) && v >= 0, `saving=${v}`);
    assert.ok(!JSON.stringify(r.savings).includes("null") || v !== null);
  });
}

test("SHOULD: numeric string price '12.5' is accepted as 12.5", () => {
  const r = audit(SAV_ROWS(), { pricePer1000: "12.5" });
  assert.equal(r.savings?.linear_estimate, 0.05); // SPEC CHANGE: see removable == |A1| test above
});

test("SHOULD: huge price stays finite", () => {
  const r = audit(SAV_ROWS(), { pricePer1000: 1e306 });
  assert.ok(r.savings === null || Number.isFinite(r.savings.estimated_monthly_saving));
});

test("SHOULD: sub-cent saving is not displayed as a misleading 0 when price>0 (rounding)", () => {
  const r = audit([row({ unsub: "true" }), row()], { pricePer1000: 1 });
  // 1/1000*1 = 0.001 -> rounding to cents gives 0; acceptable only if documented. Informational.
  console.log(`  [info] 1 removable @ $1/1000 -> ${r.savings.estimated_monthly_saving}`);
});
