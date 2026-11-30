// Large-data timing (record only). Spec AC4: 50k rows < 5 s; 100k is extrapolated as SHOULD < 10 s.
import { test } from "node:test";
import assert from "node:assert/strict";
import { runAudit, applyTier, fixCSV } from "../../engine/audit.js";
import { HEAD, AS_OF } from "./_util.mjs";

test("SHOULD: 100k rows with realistic mix (dups, CJK names, dates) < 10 s; records timing", () => {
  const lines = [HEAD.join(",") + ",zz_custom_a,zz_custom_b"];
  const stages = ["lead", "subscriber", "", "customer"];
  for (let i = 0; i < 100000; i++) {
    const dup = i % 50 === 0 ? i - 1 : i;
    lines.push([
      i + 1, i % 7 ? `Qa${dup}` : `測試${dup}`, `Fake${dup}`, i % 33 === 0 ? `info@f${i}.example.com` : `qa${dup}@example.com`,
      `Fakeco ${dup % 900}`, stages[i % 4], i % 9 ? "1" : "", i % 5 ? "true" : "false", i % 40 === 0 ? "true" : "",
      i % 77 === 0 ? "Unknown user" : "", i % 3 ? "2026-10-01 00:00" : "", "", i % 11 === 0 ? "15/01/2024" : "",
      "2023-01-01 00:00", i % 2 ? "x" : "", i === 5 ? "y" : "",
    ].join(","));
  }
  const text = lines.join("\r\n");
  const t0 = Date.now();
  const r = runAudit(text, { asOf: AS_OF, pricePer1000: 10 });
  const t1 = Date.now();
  const csv = fixCSV(applyTier(r, true));
  const t2 = Date.now();
  console.log(`  [info] 100k rows (${(text.length / 1e6).toFixed(1)} MB): audit ${t1 - t0} ms, fixCSV ${t2 - t1} ms, fix rows ${csv.split("\n").length - 1}`);
  assert.equal(r.totals.contacts, 100000);
  assert.ok(t1 - t0 < 10000, `${t1 - t0} ms`);
});
