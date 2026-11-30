// A2 inactivity + date parsing — held-out tests from the spec.
// Spec: marketing contacts with no engagement (last open / click / activity) for >= inactiveDays
// (default 365); fall back to create date if no engagement. Unparsable dates must not be silently
// counted as inactive OR active without a data-issue note.
import { test } from "node:test";
import assert from "node:assert/strict";
import { parseDate } from "../../engine/audit.js";
import { row, audit, idsOf } from "./_util.mjs";

const iso = (d) => (d ? d.toISOString() : null);
const dayOf = (d) => (d ? d.toISOString().slice(0, 10) : null);

// ---------- parseDate on formats ----------
test("MUST: ISO date", () => assert.equal(dayOf(parseDate("2024-01-15")), "2024-01-15"));
test("MUST: HubSpot export style '2024-01-15 10:23'", () =>
  assert.equal(iso(parseDate("2024-01-15 10:23")), "2024-01-15T10:23:00.000Z"));
test("MUST: ISO with Z", () => assert.equal(iso(parseDate("2024-01-15T10:23:00Z")), "2024-01-15T10:23:00.000Z"));
test("MUST: ISO with negative offset crossing midnight", () =>
  assert.equal(iso(parseDate("2024-01-15T23:30:00-05:00")), "2024-01-16T04:30:00.000Z"));
test("MUST: ISO with milliseconds and +08:00", () =>
  assert.equal(iso(parseDate("2024-01-15T08:00:00.123+08:00")), "2024-01-15T00:00:00.123Z"));
test("MUST: epoch milliseconds", () => assert.equal(iso(parseDate("1705314180000")), "2024-01-15T10:23:00.000Z"));
test("MUST: leap day 2024-02-29 is valid", () => assert.equal(dayOf(parseDate("2024-02-29")), "2024-02-29"));
test("MUST: invalid calendar date 2024-02-31 is rejected", () => assert.equal(parseDate("2024-02-31"), null));
test("MUST: 2023-02-29 (non-leap) is rejected", () => assert.equal(parseDate("2023-02-29"), null));
test("MUST: 2024-00-10 / 2024-01-00 / 2024-01-32 rejected", () => {
  for (const s of ["2024-00-10", "2024-01-00", "2024-01-32", "2024-01-15 25:00"]) assert.equal(parseDate(s), null, s);
});
test("MUST: empty / whitespace / garbage return null without throwing", () => {
  for (const s of ["", "   ", "N/A", "null", "-", "0000-00-00", undefined, null]) assert.equal(parseDate(s), null, String(s));
});

// Unambiguous non-ISO formats: the spec does not list accepted formats; parsing them correctly is SHOULD.
for (const [s, want] of [
  ["01/15/2024", "2024-01-15"],      // US, unambiguous (15 > 12)
  ["15/01/2024", "2024-01-15"],      // EU, unambiguous
  ["15.01.2024", "2024-01-15"],      // DE
  ["Jan 15, 2024", "2024-01-15"],
  ["2024/1/15", "2024-01-15"],       // zh/ja Excel style
  ["2024/01/15 10:23", "2024-01-15"],
  ["2024年1月15日", "2024-01-15"],
]) {
  test(`SHOULD: unambiguous format "${s}" parses to ${want}`, () => assert.equal(dayOf(parseDate(s)), want));
}

test("SHOULD: ambiguous 03/04/2024 is NOT silently guessed (null or noted)", () => {
  // Either reject, or the audit must surface it as a data issue (checked below via runAudit).
  const d = parseDate("03/04/2024");
  assert.ok(d === null, `guessed ${iso(d)}`);
});

test("SHOULD: epoch seconds (10 digits) are not misread as 1970", () => {
  const d = parseDate("1705314180");
  assert.ok(d === null || d.getUTCFullYear() === 2024, iso(d));
});

// ---------- A2 behaviour ----------
test("MUST: inactive boundary — exactly 365 days is inactive, 364 is active", () => {
  const a = row({ open: "", activity: "2025-11-30 00:00", created: "2020-01-01" });
  const b = row({ open: "", activity: "2025-12-01 00:00", created: "2020-01-01" });
  const r = audit([a, b]);
  assert.ok(idsOf(r, "A2").has(a.id), "365 days should be inactive (>=)");
  assert.ok(!idsOf(r, "A2").has(b.id), "364 days should be active");
});

test("MUST: latest of open/click/activity counts (old open, recent click => active)", () => {
  const a = row({ open: "2020-01-01", click: "2026-10-01", activity: "", created: "2019-01-01" });
  const b = row({ open: "2020-01-01", click: "", activity: "2026-10-01", created: "2019-01-01" });
  const r = audit([a, b]);
  assert.ok(!idsOf(r, "A2").has(a.id) && !idsOf(r, "A2").has(b.id));
});

test("MUST: no engagement falls back to create date", () => {
  const old = row({ open: "", click: "", activity: "", created: "2020-01-01" });
  const fresh = row({ open: "", click: "", activity: "", created: "2026-11-01" });
  const r = audit([old, fresh]);
  assert.ok(idsOf(r, "A2").has(old.id));
  assert.ok(!idsOf(r, "A2").has(fresh.id));
});

test("MUST: non-marketing contacts are never in A2", () => {
  const nm = row({ mkt: "false", open: "", created: "2015-01-01" });
  assert.ok(!idsOf(audit([nm, row()]), "A2").has(nm.id));
});

test("MUST: inactiveDays option is respected", () => {
  const c = row({ open: "2026-09-01", created: "2020-01-01" }); // ~90 days
  assert.ok(idsOf(audit([c]), "A2").size === 0);
  assert.ok(idsOf(audit([c], { inactiveDays: 30 }), "A2").has(c.id));
});

test("SHOULD: no engagement AND no/unparsable create date => not counted inactive, and noted", () => {
  const c = row({ open: "", click: "", activity: "", created: "" });
  const r = audit([c, row()]);
  assert.ok(!idsOf(r, "A2").has(c.id), "cannot claim inactivity without any date");
  assert.ok(Object.keys(r.data_issues ?? {}).length > 0, "should note missing dates: " + JSON.stringify(r.data_issues));
});

test("MUST: an unparsable engagement date produces a data-issue note", () => {
  const c = row({ open: "", activity: "31/31/2026", created: "2020-01-01" });
  const r = audit([c, row()]);
  const total = Object.values(r.data_issues ?? {}).reduce((s, v) => s + (typeof v === "number" ? v : 0), 0);
  assert.ok(total >= 1, JSON.stringify(r.data_issues));
});

test("SHOULD: recent engagement in an unrecognised-but-unambiguous format is not flagged inactive", () => {
  // last activity 15 Nov 2026 (EU), created 2020 -> contact is ACTIVE
  const c = row({ open: "", activity: "15/11/2026", created: "2020-01-01" });
  const r = audit([c, row()]);
  assert.ok(!idsOf(r, "A2").has(c.id), "contact with recent activity reported as inactive");
});

test("MUST: unparsable create date (only date) yields a data-issue note", () => {
  const c = row({ open: "", click: "", activity: "", created: "2024-02-31" });
  const r = audit([c, row()]);
  const total = Object.values(r.data_issues ?? {}).reduce((s, v) => s + (typeof v === "number" ? v : 0), 0);
  assert.ok(total >= 1, JSON.stringify(r.data_issues));
});

test("SHOULD: future-dated engagement is treated as active and not crash", () => {
  const c = row({ open: "2031-01-01", created: "2020-01-01" });
  assert.ok(!idsOf(audit([c]), "A2").has(c.id));
});
