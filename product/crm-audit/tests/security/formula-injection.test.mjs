// SEC: CSV / spreadsheet formula injection in the downloadable fix list.
import { test } from "node:test";
import assert from "node:assert/strict";
import { toCSV, parseCSV } from "../../engine/csv.js";
import { runAudit, applyTier, fixCSV } from "../../engine/audit.js";

const TRIGGERS = ["=1+1", "+1+1", "-1+1", "@SUM(A1)", "\t=1+1", "\r=1+1", "=HYPERLINK(\"http://x\",\"y\")",
  "=cmd|' /C calc'!A0", "+\"a\"&\"b\"", "-2+3"];

test("toCSV prefixes every formula trigger and round-trips the value", () => {
  for (const v of TRIGGERS) {
    const out = toCSV([[v]]);
    const cell = parseCSV("h\r\n" + out).records[0][0];
    assert.equal(cell, "'" + v, `not neutralised: ${JSON.stringify(v)}`);
  }
});

test("fix list neutralises formulas arriving via Record IDs and custom header names", () => {
  const evilHeader = "=HYPERLINK(\"http://evil\",\"x\")";
  const csv = ["Record ID,Email,Marketing contact status,Unsubscribed from all email,\"" + evilHeader.replace(/"/g, '""') + "\"",
    ...TRIGGERS.map((t, i) => `"${t.replace(/"/g, '""')}${i}",u${i}@ex.com,true,true,`)].join("\n");
  const out = fixCSV(applyTier(runAudit(csv, { asOf: "2026-11-30" }), true));
  const { records } = parseCSV(out);
  assert.ok(records.length > TRIGGERS.length);
  for (const row of records) for (const cell of row) {
    assert.ok(!/^[=+\-@\t\r]/.test(cell), `live formula cell in fix list: ${JSON.stringify(cell)}`);
  }
});
