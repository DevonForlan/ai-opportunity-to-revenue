// CSV import robustness — held-out tests from the spec (F1, AC2, AC3, AC8, "never crashes").
import { test } from "node:test";
import assert from "node:assert/strict";
import { runAudit } from "../../engine/audit.js";
import { parseCSV } from "../../engine/csv.js";
import { mapHeader } from "../../engine/mapping.js";
import { AS_OF, HEAD, row, toCsvText, audit, idsOf, finding, isReadableError } from "./_util.mjs";

function base() {
  return [row({ unsub: "true" }), row({ bounce: "BOUNCED" }), row(), row({ email: "info@example.com" })];
}
const ref = () => audit(base());

/** run and require either a result or a readable Error */
function safeRun(text, opts = {}) {
  try {
    return { r: runAudit(text, { asOf: AS_OF, ...opts }) };
  } catch (e) {
    assert.ok(isReadableError(e), `unreadable error: ${e && e.stack}`);
    return { e };
  }
}

test("MUST: LF, CRLF give identical results", () => {
  const rows = base();
  const a = runAudit(toCsvText(rows, { eol: "\n" }), { asOf: AS_OF });
  const b = runAudit(toCsvText(rows, { eol: "\r\n" }), { asOf: AS_OF });
  assert.equal(a.totals.contacts, 4);
  assert.deepEqual(a.findings.map((f) => f.count), b.findings.map((f) => f.count));
});

test("SHOULD: CR-only line endings (classic Mac / some Excel exports)", () => {
  const { r } = safeRun(toCsvText(base(), { eol: "\r" }));
  assert.ok(r, "threw on CR-only file");
  assert.equal(r.totals.contacts, 4);
});

test("MUST: UTF-8 BOM is handled (Record ID still found)", () => {
  const r = runAudit("﻿" + toCsvText(base()), { asOf: AS_OF });
  assert.equal(r.totals.contacts, 4);
  assert.deepEqual(r.not_evaluated, ref().not_evaluated);
});

test("MUST: quoted newlines and commas inside a field", () => {
  const rows = base();
  rows[2].company = 'Fakeco "Multi"\nLine, Inc';
  const r = runAudit(toCsvText(rows), { asOf: AS_OF });
  assert.equal(r.totals.contacts, 4);
});

test("SHOULD: semicolon-delimited export (EU Excel) is detected", () => {
  const text = toCsvText(base()).replace(/,/g, ";"); // no commas inside values in base()
  const { r, e } = safeRun(text);
  assert.ok(r, `rejected semicolon CSV: ${e?.message}`);
  assert.equal(r.totals.contacts, 4);
  assert.equal(idsOf(r, "A1").size, 2);
});

test("SHOULD: tab-delimited export is detected", () => {
  const text = toCsvText(base()).replace(/,/g, "\t");
  const { r, e } = safeRun(text);
  assert.ok(r, `rejected TSV: ${e?.message}`);
  assert.equal(r.totals.contacts, 4);
});

test("SHOULD: semicolon file that is rejected names the delimiter problem", () => {
  const text = toCsvText(base()).replace(/,/g, ";");
  const { e } = safeRun(text);
  if (e) assert.match(e.message, /delimit|semicolon|separat|comma/i, e.message);
});

test("MUST: UTF-16LE file mis-decoded as UTF-8 => readable error, no crash; SHOULD mention encoding", () => {
  const buf = Buffer.concat([Buffer.from([0xff, 0xfe]), Buffer.from(toCsvText(base()), "utf16le")]);
  const text = new TextDecoder("utf-8").decode(buf);
  const { r, e } = safeRun(text);
  if (r) assert.ok(false, `accepted UTF-16 garbage as ${r.totals.contacts} contacts without error`);
  assert.match(e.message, /UTF-16|encoding|Unicode|UTF-8/i, e.message);
});

test("SHOULD: UTF-16 text already decoded correctly (JS string) works", () => {
  const buf = Buffer.concat([Buffer.from([0xff, 0xfe]), Buffer.from(toCsvText(base()), "utf16le")]);
  const text = new TextDecoder("utf-16le").decode(buf); // TextDecoder strips BOM by default
  assert.equal(runAudit(text, { asOf: AS_OF }).totals.contacts, 4);
});

test("MUST: empty file => readable error", () => {
  const { e } = safeRun("");
  assert.ok(e, "no error for empty file");
});

test("MUST: whitespace/blank-lines-only file => readable error", () => {
  const { e } = safeRun("\r\n\n   \n");
  assert.ok(e, "no error for blank file");
});

test("MUST: header-only file => 0 contacts, no crash; SHOULD not claim a perfect score", () => {
  const r = runAudit(HEAD.join(",") + "\n", { asOf: AS_OF });
  assert.equal(r.totals.contacts, 0);
});

test("SHOULD: header-only file — health score is not a misleading 100", () => {
  const r = runAudit(HEAD.join(",") + "\n", { asOf: AS_OF });
  assert.ok(r.health_score === null || r.health_score === undefined, `score=${r.health_score} for 0 contacts`);
});

test("MUST: missing Record ID column => readable error naming Record ID", () => {
  const text = toCsvText(base(), { head: HEAD.slice(1) });
  const { e } = safeRun(text);
  assert.ok(e && /Record ID/i.test(e.message));
});

test("SHOULD: Record ID by internal name hs_object_id is accepted", () => {
  const head = ["hs_object_id", ...HEAD.slice(1)];
  const text = toCsvText(base()).replace(/^Record ID/, "hs_object_id");
  const { r, e } = safeRun(text);
  assert.ok(r, e?.message);
  void head;
});

test("MUST: blank Record IDs never appear as '' in any output; SHOULD be noted", () => {
  const rows = base();
  rows[0].id = "";
  rows[1].id = "   ";
  const r = audit(rows);
  for (const f of r.findings) assert.ok(!f.affected_ids.some((x) => String(x).trim() === ""), f.id);
  assert.ok(Object.keys(r.data_issues).some((k) => /id/i.test(k)), JSON.stringify(r.data_issues));
});

test("MUST: duplicated header columns — no crash; SHOULD be reported", () => {
  const text = "Record ID,Email,Email,Marketing contact status\n1,a1@example.com,b1@example.com,true\n2,a2@example.com,,true\n";
  const r = runAudit(text, { asOf: AS_OF });
  assert.equal(r.totals.contacts, 2);
  assert.ok(r.columns.duplicate_columns.length >= 1, JSON.stringify(r.columns));
});

test("MUST: ragged rows (short and long) — no crash; SHOULD be noted", () => {
  const text = toCsvText(base()) + "123,OnlyTwo\n124," + "x,".repeat(40) + "\n";
  const r = runAudit(text, { asOf: AS_OF });
  assert.ok(r.totals.contacts >= 4);
  assert.ok(Object.keys(r.data_issues).length > 0, JSON.stringify(r.data_issues));
});

test("MUST: unterminated quote — no crash; SHOULD be noted", () => {
  const text = toCsvText(base()) + '999,"Unclosed,Fake,qa@example.com\n1000,x,y,z@example.com\n';
  const { r } = safeRun(text);
  if (r) assert.ok(Object.keys(r.data_issues).some((k) => /quote/i.test(k)), JSON.stringify(r.data_issues));
});

test("MUST: huge single field (8 MB) — no crash; record time", () => {
  const rows = base();
  rows[2].company = "Z".repeat(8 * 1024 * 1024);
  const text = toCsvText(rows);
  const t0 = Date.now();
  const { r } = safeRun(text);
  console.log(`  [info] 8MB field: ${Date.now() - t0} ms, ok=${!!r}`);
  assert.ok(Date.now() - t0 < 10000);
});

test("MUST: binary garbage — readable error or result, never a raw crash", () => {
  let s = 12345;
  const bytes = new Uint8Array(200000).map(() => ((s = (s * 1103515245 + 12345) & 0x7fffffff) >> 16) & 0xff);
  for (const dec of ["utf-8", "latin1"]) {
    const text = new TextDecoder(dec).decode(bytes);
    safeRun(text);
    safeRun("Record ID,Email\n" + text);
  }
});

test("MUST: non-string inputs (null, undefined, number, object) => readable error", () => {
  for (const bad of [null, undefined, 42, {}, [], new Uint8Array([1, 2])]) {
    try {
      runAudit(bad, { asOf: AS_OF });
      assert.fail(`accepted ${Object.prototype.toString.call(bad)}`);
    } catch (e) {
      if (e?.code === "ERR_ASSERTION") throw e;
      assert.ok(isReadableError(e), `${String(bad)} -> ${e?.message}`);
    }
  }
});

test("MUST: invalid asOf option => readable error or sane default, no NaN dates", () => {
  for (const asOf of ["not-a-date", "", null]) {
    try {
      const r = runAudit(toCsvText(base()), { asOf });
      assert.ok(!/NaN|Invalid/.test(String(r.as_of)), `as_of=${r.as_of}`);
    } catch (e) {
      if (e?.code === "ERR_ASSERTION") throw e;
      assert.ok(isReadableError(e), e?.message);
    }
  }
});

test("MUST: header mapping is case/space-insensitive for display labels", () => {
  const head = HEAD.map((h) => "  " + h.toUpperCase().replace(/ /g, "   ") + " ");
  const r = runAudit(toCsvText(base(), { head: HEAD }).replace(/^[^\n]*/, head.join(",")), { asOf: AS_OF });
  // A6 is legitimately not_evaluated: base() has no custom columns.
  assert.deepEqual(r.not_evaluated.filter((x) => x !== "A6"), []);
  assert.deepEqual(r.columns.custom, []);
});

test("MUST: header mapping by HubSpot internal names", () => {
  const internal = ["hs_object_id", "firstname", "lastname", "email", "company", "lifecyclestage",
    "hubspot_owner_id", "hs_marketable_status", "hs_email_optout", "hs_email_hard_bounce_reason_enum",
    "hs_email_last_open_date", "hs_email_last_click_date", "notes_last_updated", "createdate"];
  const text = toCsvText(base()).replace(/^[^\n]*/, ["Record ID", ...internal.slice(1)].join(","));
  const m = mapHeader(["Record ID", ...internal.slice(1)]);
  const r = runAudit(text, { asOf: AS_OF });
  // A6 is legitimately not_evaluated (no custom columns); no internal name may fall through to "custom".
  assert.deepEqual(r.not_evaluated.filter((x) => x !== "A6"), [], JSON.stringify(r.columns.missing));
  assert.deepEqual(m.custom.map((c) => c.name), []);
  assert.equal(idsOf(r, "A1").size, 2);
});

test("MUST: missing columns => not_evaluated, never '0 problems'", () => {
  const head = HEAD.filter((h) => !/Unsubscribed|bounce/i.test(h));
  const r = audit(base(), {}, { head });
  assert.ok(r.not_evaluated.includes("A1"));
  assert.ok(!r.evaluated.includes("A1"));
});

test("SHOULD: only the unsubscribe column present (no bounce column) => A1 partial, still finds unsubscribes", () => {
  const head = HEAD.filter((h) => !/bounce/i.test(h));
  const r = audit(base(), {}, { head });
  const f = finding(r, "A1");
  assert.ok(f.count >= 1 || r.not_evaluated.includes("A1"), "A1 evaluated but reported 0 though 1 unsubscribed exists");
});

test("MUST: parseCSV returns header/records for simple input (API sanity)", () => {
  const p = parseCSV("a,b\n1,2\n");
  assert.deepEqual(p.header, ["a", "b"]);
  assert.equal(p.records.length, 1);
});
