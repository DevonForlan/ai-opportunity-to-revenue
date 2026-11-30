// Browser capacity test: generates synthetic HubSpot-shaped exports of N rows, loads each into the built page in
// a real browser (default Chrome; BROWSER=msedge|firefox|webkit) and records time to results, peak JS heap
// (Chromium only, via CDP) and failures. Output: JSON lines + a Markdown table on stdout.
// Usage: node tools/perf-browser.mjs [10000,50000,100000,500000,1000000]
import { writeFileSync, mkdtempSync, statSync, createWriteStream } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { chromium, firefox, webkit } from "playwright";
import { build } from "../build.mjs";

const SIZES = (process.argv[2] || "10000,50000,100000,500000,1000000").split(",").map(Number);
const BROWSER = process.env.BROWSER || "chrome";
const dir = mkdtempSync(join(tmpdir(), "crm-audit-perf-"));
const { out } = build({ out: join(dir, "app.html"), product: null });

const HEAD = ["Record ID", "First Name", "Last Name", "Email", "Phone Number", "Company Name", "Lifecycle Stage",
  "Contact owner", "Marketing contact status", "Unsubscribed from all email", "Email hard bounce reason",
  "Last marketing email open date", "Last marketing email click date", "Last Activity Date", "Create Date",
  "Record source", "Industry Segment", "Favourite Product", "Legacy Score"];
async function makeCsv(n, file) {
  const ws = createWriteStream(file);
  const write = (s) => new Promise((r) => (ws.write(s) ? r() : ws.once("drain", r)));
  await write(HEAD.join(",") + "\r\n");
  let buf = [];
  for (let i = 1; i <= n; i++) {
    const dup = i % 50 === 0 ? i - 1 : i;
    const d = (k) => `202${(i + k) % 6}-${String(1 + ((i + k) % 12)).padStart(2, "0")}-${String(1 + ((i * 7 + k) % 28)).padStart(2, "0")} 10:${String(i % 60).padStart(2, "0")}`;
    buf.push([i, `First${dup}`, `Last${dup}`, `user${dup}@example${dup % 997}.com`, `+1555${String(i).padStart(7, "0")}`,
      `Company ${dup % 20000} Inc`, i % 9 ? "Lead" : "", i % 13 ? `Owner ${i % 40}` : "", i % 4 ? "Marketing contact" : "Non-marketing contact",
      i % 37 === 0 ? "True" : "False", i % 53 === 0 ? "Mailbox does not exist" : "", i % 3 ? d(1) : "", i % 5 ? d(2) : "", d(3), d(4),
      i % 7 ? "Import" : "Forms", i % 11 ? "SMB" : "", i % 400 === 0 ? "X" : "", ""].join(","));
    if (buf.length === 5000) { await write(buf.join("\r\n") + "\r\n"); buf = []; }
  }
  if (buf.length) await write(buf.join("\r\n") + "\r\n");
  await new Promise((r) => ws.end(r));
}

const launch = { chrome: () => chromium.launch({ channel: "chrome" }), msedge: () => chromium.launch({ channel: "msedge" }),
  firefox: () => firefox.launch(), webkit: () => webkit.launch() }[BROWSER];
const rows = [];
for (const n of SIZES) {
  const file = join(dir, `contacts-${n}.csv`);
  await makeCsv(n, file);
  const mb = statSync(file).size / 1024 / 1024;
  const browser = await launch();
  const page = await browser.newPage();
  let peak = 0, cdp = null, timer = null, crashed = false, error = null;
  page.on("crash", () => { crashed = true; });
  if (BROWSER === "chrome" || BROWSER === "msedge") {
    cdp = await page.context().newCDPSession(page);
    await cdp.send("Performance.enable");
    timer = setInterval(async () => {
      try {
        const { metrics } = await cdp.send("Performance.getMetrics");
        const h = metrics.find((m) => m.name === "JSHeapUsedSize");
        if (h && h.value > peak) peak = h.value;
      } catch { /* page busy or gone */ }
    }, 1000);
  }
  await page.goto(pathToFileURL(out).href);
  const t0 = Date.now();
  let ms = null, shown = null;
  try {
    await page.setInputFiles("#file", file);
    await page.waitForFunction(() => !document.getElementById("results").classList.contains("hidden") ||
      !document.getElementById("error").classList.contains("hidden"), null, { timeout: 600000, polling: 250 });
    ms = Date.now() - t0;
    error = await page.evaluate(() => (document.getElementById("error").classList.contains("hidden") ? null : document.getElementById("error").textContent));
    shown = await page.evaluate(() => document.getElementById("k-contacts").textContent);
    const st = await page.evaluate(() => document.getElementById("file-status").textContent);
    var inPage = (st.match(/([\d.]+) s$/) || [])[1];
    // re-render (settings change) cost
    const t1 = Date.now();
    await page.click("#settings summary");
    await page.fill("#price", "50");
    await page.waitForFunction(() => document.getElementById("saving-box").classList.contains("hidden") === false, null, { timeout: 600000 });
    var rerender = Date.now() - t1;
  } catch (e) { error = crashed ? "TAB CRASHED (out of memory?)" : String(e.message || e).split("\n")[0]; }
  if (timer) clearInterval(timer);
  await browser.close().catch(() => {});
  const row = { browser: BROWSER, rows: n, file_mb: +mb.toFixed(1), load_and_audit_s: ms == null ? null : +(ms / 1000).toFixed(1),
    in_page_audit_s: typeof inPage === "string" ? Number(inPage) : null,
    rerender_s: typeof rerender === "number" ? +(rerender / 1000).toFixed(1) : null,
    peak_js_heap_mb: peak ? Math.round(peak / 1024 / 1024) : null, contacts_shown: shown, error };
  rows.push(row);
  console.log(JSON.stringify(row));
}
console.log("\n| browser | rows | file MB | total from file pick, s | in-page parse+audit, s | re-render s | peak JS heap MB | result |\n|---|---|---|---|---|---|---|---|");
for (const r of rows) console.log(`| ${r.browser} | ${r.rows.toLocaleString("en-US")} | ${r.file_mb} | ${r.load_and_audit_s ?? "—"} | ${r.in_page_audit_s ?? "—"} | ${r.rerender_s ?? "—"} | ${r.peak_js_heap_mb ?? "n/a"} | ${r.error ? r.error : "OK (" + r.contacts_shown + ")"} |`);
