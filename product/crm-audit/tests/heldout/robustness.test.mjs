// Held-out: 200k-row export performance and garbage/binary input robustness.
import { test } from "node:test";
import { performance } from "node:perf_hooks";
import { runAudit } from "../../engine/audit.js";
import { fileToTexts } from "../../engine/files.js";
import { assert, AS_OF, F, expectErrorOrOk, prng, makeZip, textsFrom } from "./helpers.mjs";

test("SHOULD: 200,000-row HubSpot export completes (< 60 s) with exact A1/A5 counts", { timeout: 300000 }, async (t) => {
  const N = 200000;
  const parts = ["Record ID,First Name,Last Name,Email,Company Name,Contact owner,Lifecycle Stage,Marketing contact status,Unsubscribed from all email,Email hard bounce reason,Last marketing email open date,Create Date"];
  for (let i = 0; i < N; i++) {
    parts.push(`${10000000 + i},First${i},Last${i},big${i}@example.com,Big Example ${i % 5000},${i % 97 === 0 ? "" : "Owner Nine"},Lead,Marketing contact,${i % 50 === 0 ? "True" : "False"},,2026-10-01 09:15,2022-01-01 10:00`);
  }
  const text = parts.join("\n") + "\n";
  const t0 = performance.now();
  const r = await runAudit(text, { asOf: AS_OF });
  const secs = (performance.now() - t0) / 1000;
  t.diagnostic(`200k rows (${(text.length / 1e6).toFixed(1)} MB) audited in ${secs.toFixed(2)} s`);
  console.log(`# HELDOUT_PERF 200k rows ${(text.length / 1e6).toFixed(1)} MB ${secs.toFixed(2)} s`);
  assert.equal(r.totals.contacts, N);
  assert.equal(F(r, "A1").count, N / 50);
  assert.equal(F(r, "A5").count, Math.ceil(N / 97));
  assert.ok(secs < 60, `took ${secs}s`);
});

const STRINGS = ["", " ", "\u0000\u0001\u0002", "a", "\"unterminated", "Record ID\n", "Record ID,Email\n\"1,x@example.com\n",
  ",".repeat(10000), "x".repeat(200000), "Record ID,Email\n" + "1,a@example.com,extra,cols\n".repeat(50), "﻿", "\r\n\r\n\r\n",
  "<html><body>not csv</body></html>", "{\"json\":true}", "Record ID;Email\n1;\u0000@example.com\n", "𐀀\uD800"];

test("MUST: garbage text input never throws a non-Error", async () => {
  for (const s of STRINGS) for (const platform of ["auto", "hubspot", "mailchimp", "generic"]) {
    await expectErrorOrOk(() => runAudit(s, { asOf: AS_OF, platform }));
  }
});

test("MUST: odd input types never throw a non-Error", async () => {
  for (const v of [null, undefined, 42, {}, [], [{}], [{ name: "x.csv" }], [{ name: null, text: null }]]) {
    await expectErrorOrOk(() => runAudit(v, { asOf: AS_OF }));
  }
});

test("MUST: random binary bytes through fileToTexts -> runAudit never throw a non-Error", async () => {
  const rnd = prng(12345);
  for (let k = 0; k < 40; k++) {
    const len = Math.floor(rnd() * 4096);
    const b = new Uint8Array(len);
    for (let i = 0; i < len; i++) b[i] = Math.floor(rnd() * 256);
    if (k % 4 === 0 && len > 4) b.set([0x50, 0x4B, 0x03, 0x04]); // fake zip magic
    const name = ["a.csv", "b.zip", "c.xlsx", "d.txt"][k % 4];
    const out = await expectErrorOrOk(() => fileToTexts(name, b));
    if (out.ok) await expectErrorOrOk(() => runAudit(textsFrom(out.value), { asOf: AS_OF }));
  }
});

test("SHOULD: zip bomb-ish / nested zip input does not hang or throw a non-Error", { timeout: 60000 }, async () => {
  const inner = makeZip([{ name: "a.csv", data: "Record ID\n1\n" }]);
  const nested = makeZip([{ name: "inner.zip", data: Buffer.from(inner) }]);
  await expectErrorOrOk(() => fileToTexts("nested.zip", nested));
  const big = makeZip([{ name: "big.csv", data: Buffer.alloc(50 * 1024 * 1024, 0x2C) }]);
  await expectErrorOrOk(async () => { const r = await fileToTexts("big.zip", big); return runAudit(textsFrom(r), { asOf: AS_OF }); });
});
