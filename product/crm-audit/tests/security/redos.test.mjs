// SEC: catastrophic backtracking (ReDoS) in EMAIL_RE, the date regexes and the company-suffix loop.
// Measured 2026-11-30 (Node, V8): all crafted inputs below run in single-digit ms; bound is generous (750 ms).
import { test } from "node:test";
import assert from "node:assert/strict";
import { runAudit, parseDate } from "../../engine/audit.js";

const BOUND_MS = 750;
const q = (s) => '"' + s.replace(/"/g, '""') + '"';
const H = "Record ID,Email,First name,Last name,Company name,Marketing contact status\n";
const time = (fn) => { const t0 = performance.now(); fn(); return performance.now() - t0; };

const N = 100_000;
const EMAILS = {
  "domain label without dot": "a@" + "a".repeat(N) + "!",
  "many short labels": "a@" + "a.".repeat(N) + "!",
  "dashes inside label": "a@a" + "-".repeat(N) + "!",
  "alternating label chars": "a@" + "a-".repeat(N) + "!",
  "long local part with dots": "a.".repeat(N) + "@",
  "long numeric TLD tail": "a@a." + "a".repeat(N) + "1",
  "unicode letters": "a@" + "é".repeat(N) + ".é!",
  "quoted local unterminated": '"' + "a".repeat(N) + "@a.com",
};

for (const [name, email] of Object.entries(EMAILS)) {
  test(`EMAIL_RE linear on crafted input: ${name}`, () => {
    const ms = time(() => runAudit(H + `1,${q(email)},x,y,z,true\n`, { asOf: "2026-11-30" }));
    assert.ok(ms < BOUND_MS, `${ms.toFixed(0)} ms`);
  });
}

test("company-suffix stripping loop is not quadratic", () => {
  for (const suffix of ["co", "inc", "corp", "公司", "ltd"]) {
    const ms = time(() => runAudit(H + `1,a@b.co,x,y,${q(suffix.repeat(50_000))},true\n2,c@d.co,x,y,${q(suffix.repeat(50_000) + "!")},true\n`,
      { asOf: "2026-11-30" }));
    assert.ok(ms < BOUND_MS, `${suffix}: ${ms.toFixed(0)} ms`);
  }
});

test("parseDate regexes are linear", () => {
  for (const s of ["1".repeat(N), "2026-01-01T" + "0".repeat(N), "2026-01-01 00:00:00." + "1".repeat(N) + "x",
    "2026-01-01" + "+".repeat(N)]) {
    const ms = time(() => parseDate(s));
    assert.ok(ms < BOUND_MS, `${ms.toFixed(0)} ms`);
  }
});
