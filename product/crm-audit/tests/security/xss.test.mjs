// SEC: XSS from CSV content / headers / filenames. Expectation: every user-controlled string reaches the DOM
// only through textContent / Text nodes; HTML-parsing sinks are never used.
import { test } from "node:test";
import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { chromium } from "playwright";
import { read, buildHtml, scriptOf } from "./_helpers.mjs";

const SINKS = [/\.innerHTML\b/, /\.outerHTML\b/, /insertAdjacentHTML/, /document\.write/, /\beval\s*\(/,
  /new\s+Function\s*\(/, /setTimeout\s*\(\s*["'`]/, /setInterval\s*\(\s*["'`]/, /\.srcdoc\b/,
  /createContextualFragment/, /DOMParser/, /setAttribute\s*\(\s*["'`](on|href|src|style)/i];

test("static: app.js and engine use no HTML-parsing or code-eval sinks", () => {
  for (const f of ["web/app.js", "web/i18n.js", "engine/audit.js", "engine/csv.js", "engine/mapping.js", "engine/license.js",
    "engine/dates.js", "engine/files.js", "engine/hubspot_labels.js"]) {
    const src = read(f);
    for (const re of SINKS) assert.ok(!re.test(src), `${f} uses sink ${re}`);
  }
});

test("static: built page script uses no HTML-parsing or code-eval sinks", async () => {
  const { html } = await buildHtml();
  const script = scriptOf(html);
  for (const re of SINKS) assert.ok(!re.test(script), `built script uses sink ${re}`);
});

// Phase 4: dynamic tests run in a real browser (Chrome) instead of a DOM stub. The page renders file names, headers,
// IDs and values; every one must stay inert text. A MutationObserver records any element the page creates that
// could execute code.
async function runInBrowser(files) {
  const { html, dir } = await buildHtml({ withKey: false });
  const page_ = join(dir, "x.html");
  writeFileSync(page_, html);
  // installed Chrome locally; Playwright-bundled Chromium in CI
  const browser = await chromium.launch({ channel: "chrome" }).catch(() => chromium.launch());
  try {
    const page = await browser.newPage();
    const dialogs = [];
    page.on("dialog", (d) => { dialogs.push(d.message()); d.dismiss(); });
    await page.goto(pathToFileURL(page_).href);
    await page.evaluate(() => {
      window.__bad = [];
      new MutationObserver((ms) => { for (const m of ms) for (const n of m.addedNodes)
        if (n.nodeType === 1 && /^(SCRIPT|IMG|IFRAME|OBJECT|EMBED|SVG|LINK|STYLE)$/i.test(n.nodeName)) window.__bad.push(n.nodeName); })
        .observe(document, { childList: true, subtree: true });
    });
    // in-memory files: the hostile name does not have to be a valid Windows file name
    await page.setInputFiles("#file", files.map(([name, text]) => ({ name, mimeType: "text/csv", buffer: Buffer.from(text) })));
    await page.waitForFunction(() => !document.getElementById("results").classList.contains("hidden") ||
      !document.getElementById("error").classList.contains("hidden"), null, { timeout: 30000 });
    // also exercise the license panel with a payload
    await page.click("#license-box summary");
    await page.fill("#license", "<img src=x onerror=alert(3)>");
    await page.click("#unlock");
    await page.waitForTimeout(300);
    return { bad: await page.evaluate(() => window.__bad), xss: await page.evaluate(() => window.__xss),
      text: await page.evaluate(() => document.body.innerText), dialogs };
  } finally { await browser.close(); }
}

test("dynamic (real browser): script/HTML payloads in headers, IDs, values and file names are inert text", async () => {
  const P = `<img src=x onerror="globalThis.__xss=1;alert(1)">`;
  const S = `</script><script>globalThis.__xss=2</script>`;
  const header = ["Record ID", "Email", "Marketing contact status", "Unsubscribed from all email", P, S, "Lifecycle stage"];
  const rows = [header.map((h) => `"${h.replace(/"/g, '""')}"`).join(",")];
  for (let i = 0; i < 30; i++) rows.push([`"${(P + i).replace(/"/g, '""')}"`, `"x${i}@ex.com"`, "true", "true", "", "",
    `"${S.replace(/"/g, '""')}"`].join(","));
  const r = await runInBrowser([["contacts.csv", rows.join("\n")]]);
  assert.deepEqual(r.bad, [], "the page created executable/embedded elements");
  assert.equal(r.xss, undefined);
  assert.deepEqual(r.dialogs, []);
  assert.ok(r.text.includes(P + "0"), "payload record ID should be shown verbatim as text");
});

test("dynamic (real browser): a hostile file name is shown only as text", async () => {
  const r = await runInBrowser([["<img src=x onerror=alert(2)>.csv", "Record ID,Email\n1,a@example.com\n"]]);
  assert.deepEqual(r.bad, []);
  assert.deepEqual(r.dialogs, []);
});