// SEC (availability): memory needed to audit the largest file the UI accepts.
// app.js accepts files up to MAX bytes. Measured 2026-11-30: ~18-21 bytes of V8 heap per byte of CSV
// (10.9 MB -> ~200 MB heap; 44.9 MB -> ~950 MB heap, 9.8 s). A browser tab typically cannot go far past
// ~4 GiB of V8 heap, and many buyer laptops have 8 GB RAM in total, so we use a 2 GiB budget for the largest
// accepted file. The test runs a 10 MB file in a child process whose heap is capped to the proportional share
// of that budget: an out-of-memory crash there means the advertised limit would crash the tab.
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { writeFileSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { read, ROOT } from "./_helpers.mjs";

const BUDGET_BYTES = 2 * 1024 ** 3;

function maxAcceptedBytes() {
  // v0.2: const MAX_FILE_MB = N; (checked against the total size of the selected files)
  const m = read("web/app.js").match(/const MAX_FILE_MB = (\d+);/);
  assert.ok(m, "could not find the file size limit in app.js");
  return Number(m[1]) * 1024 * 1024;
}

// DEFECT (low): the 200 MB limit is ~10x larger than what the engine can process within a sane heap.
test("largest accepted file fits a 2 GiB heap budget (scaled test)", () => {
  const max = maxAcceptedBytes();
  const dir = mkdtempSync(join(tmpdir(), "crm-audit-mem-"));
  const script = join(dir, "run.mjs");
  writeFileSync(script, `
    import { runAudit } from ${JSON.stringify(pathToFileURL(join(ROOT, "engine", "audit.js")).href)};
    const H = "Record ID,Email,First name,Last name,Company name,Marketing contact status,Create date,Lifecycle stage,Contact owner,Unsubscribed from all email,Last activity date\\n";
    const parts = [H];
    for (let i = 0; i < 100000; i++) parts.push(i + ",user" + i + "@example" + (i % 977) + ".com,First" + i + ",Last" + i +
      ",Company " + (i % 5000) + " Inc,true,2024-01-0" + (1 + (i % 9)) + ",lead," + (i % 50) + ",false,2025-03-0" + (1 + (i % 9)) + "\\n");
    const csv = parts.join("");
    process.stdout.write(String(csv.length) + "\\n");
    runAudit(csv, { asOf: "2026-11-30" });
    process.stdout.write("ok\\n");
  `);
  const sampleBytes = 10.9e6; // size of the generated CSV (checked below)
  const heapMb = Math.max(32, Math.floor((BUDGET_BYTES * (sampleBytes / max)) / 1024 ** 2));
  const res = spawnSync(process.execPath, [`--max-old-space-size=${heapMb}`, script], { encoding: "utf8", timeout: 120000 });
  const [len] = res.stdout.split("\n");
  assert.ok(Math.abs(Number(len) - sampleBytes) / sampleBytes < 0.05, `sample size drifted: ${len}`);
  assert.ok(res.status === 0 && res.stdout.includes("ok"),
    `OOM at ${heapMb} MB heap for a ${(sampleBytes / 1e6).toFixed(1)} MB file -> a ${(max / 1024 ** 2).toFixed(0)} MB ` +
    `file would need far more than ${(BUDGET_BYTES / 1024 ** 3).toFixed(0)} GiB. Lower the limit or stream-parse.`);
});
