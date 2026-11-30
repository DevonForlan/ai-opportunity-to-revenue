// Real-browser end-to-end tests (Playwright). Run: npm run test:e2e  (BROWSERS=chrome,msedge,firefox,webkit)
// Opens the built single-file page over file://, uses real file inputs, drag-and-drop, clicks and downloads, and
// asserts no network requests are made. Synthetic data only.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, writeFileSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { chromium, firefox, webkit } from "playwright";
import { build } from "../../build.mjs";
import { signLicense } from "../../engine/license.js";
import { zipStore } from "./zip.mjs";

const ROOT = new URL("../../", import.meta.url);
const fixture = readFileSync(new URL("tests/fixtures/portal.csv", ROOT), "utf8");
const BROWSERS = (process.env.BROWSERS || "chrome,msedge,firefox,webkit").split(",").map((s) => s.trim()).filter(Boolean);
const LAUNCH = {
  chrome: () => chromium.launch({ channel: "chrome" }),
  chromium: () => chromium.launch(), // Playwright-bundled Chromium (CI)
  msedge: () => chromium.launch({ channel: "msedge" }),
  firefox: () => firefox.launch(),
  webkit: () => webkit.launch(),
};

let dir, pageUrl, goodKey, expiredKey;
before(async () => {
  dir = mkdtempSync(join(tmpdir(), "crm-audit-e2e-"));
  const kp = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]);
  writeFileSync(join(dir, "pub.json"), JSON.stringify(await crypto.subtle.exportKey("jwk", kp.publicKey)));
  const priv = await crypto.subtle.exportKey("jwk", kp.privateKey);
  goodKey = await signLicense({ v: 1, sub: "ord_e2etest1", plan: "pro", exp: "2099-12-31" }, priv);
  expiredKey = await signLicense({ v: 1, sub: "ord_e2etest2", plan: "pro", exp: "2020-01-01" }, priv);
  const { out } = build({ publicKeyPath: join(dir, "pub.json"), out: join(dir, "app.html"), product: null });
  pageUrl = pathToFileURL(out).href;
  writeFileSync(join(dir, "contacts.csv"), fixture);
  writeFileSync(join(dir, "contacts.zip"), zipStore([{ name: "hubspot-crm-exports-all-contacts.csv", data: Buffer.from(fixture) }]));
  writeFileSync(join(dir, "book.xlsx"), zipStore([{ name: "xl/workbook.xml", data: Buffer.from("<workbook/>") },
    { name: "[Content_Types].xml", data: Buffer.from("<Types/>") }]));
  writeFileSync(join(dir, "empty.csv"), "");
  const lines = fixture.split("\r\n");
  const head = lines[0].split(",");
  const drop = new Set(["Unsubscribed from all email", "Email hard bounce reason"]);
  const keep = head.map((h, i) => (drop.has(h) ? -1 : i)).filter((i) => i >= 0);
  // naive column drop is fine: the fixture has no quoted commas in these columns
  writeFileSync(join(dir, "missing.csv"), lines.map((l) => { const c = l.split(","); return keep.map((i) => c[i]).join(","); }).join("\r\n"));
  writeFileSync(join(dir, "semicolon.csv"), "Record ID;Email;Marketing contact status;Unsubscribed from all email\r\n1;a@example.com;Marketing contact;true\r\n2;b@example.com;Marketing contact;false\r\n");
});

async function open(browserName, viewport = { width: 1366, height: 900 }) {
  const browser = await LAUNCH[browserName]();
  const context = await browser.newContext({ acceptDownloads: true, viewport, locale: "en-US" });
  const page = await context.newPage();
  const requests = [], errors = [];
  page.on("request", (r) => { if (!r.url().startsWith("file:") && !r.url().startsWith("blob:") && !r.url().startsWith("data:")) requests.push(r.url()); });
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  await page.goto(pageUrl);
  return { browser, page, requests, errors };
}

const upload = (page, ...names) => page.setInputFiles("#file", names.map((n) => join(dir, n)));
const waitResults = (page) => page.waitForSelector("#results:not(.hidden) #findings article", { timeout: 60000 });

for (const b of BROWSERS) {
  test(`[${b}] upload, results, free tier, license, downloads, errors, i18n, reload`, async () => {
    const { browser, page, requests, errors } = await open(b);
    try {
      // 1. empty state
      assert.equal(await page.locator("#results").isHidden(), true);
      assert.match(await page.locator("h1").textContent(), /Contact Audit/);
      // 2. upload via file input
      await page.click("#settings summary");
      await page.fill("#price", "50");
      await upload(page, "contacts.csv");
      await waitResults(page);
      assert.equal(await page.locator("#findings article").count(), 6);
      assert.match(await page.locator("#k-score").textContent(), /^\d+\/100$/);
      assert.match(await page.locator("#file-status").textContent(), /3,061 contacts/);
      // 3. free tier: IDs are samples only, fix list locked
      assert.equal(await page.locator("#dl-csv").isDisabled(), true);
      const a1ids = (await page.locator('article[data-check="A1"] .ids').textContent()).split(",").filter((s) => s.trim());
      assert.ok(a1ids.length <= 10, `A1 shows ${a1ids.length} ids in free tier`);
      // 4. bad license shows a message (UX P0-2), expired key a different one
      await page.click("#license-box summary");
      await page.fill("#license", "abc");
      await page.click("#unlock");
      await page.waitForFunction(() => document.getElementById("license-msg").textContent.length > 0);
      assert.match(await page.locator("#license-msg").textContent(), /complete license key/);
      await page.fill("#license", expiredKey);
      await page.click("#unlock");
      await page.waitForFunction(() => /expired/.test(document.getElementById("license-msg").textContent));
      // 5. valid license unlocks
      await page.fill("#license", goodKey);
      await page.click("#unlock");
      await page.waitForFunction(() => !document.getElementById("dl-csv").disabled);
      assert.match(await page.locator("#license-ref").textContent(), /ord_e2etest1/);
      const a1all = (await page.locator('article[data-check="A1"] .ids').textContent()).split(",").filter((s) => s.trim());
      assert.equal(a1all.length, 60);
      // 6. downloads: fix list CSV, JSON
      const [dl] = await Promise.all([page.waitForEvent("download"), page.click("#dl-csv")]);
      const csv = readFileSync(await dl.path(), "utf8");
      assert.match(csv, /^Record ID,object,issue,severity,recommended_action/);
      assert.ok(!/@/.test(csv.replace(/'@/g, "")), "no emails in fix list");
      const [dj] = await Promise.all([page.waitForEvent("download"), page.click("#dl-json")]);
      const json = JSON.parse(readFileSync(await dj.path(), "utf8"));
      assert.equal(json.tier, "licensed");
      assert.equal(json.license_ref, "ord_e2etest1");
      // 7. savings box (price 50 per 1,000-block)
      assert.equal(await page.locator("#saving-box").isVisible(), true);
      // 8. i18n
      await page.click("#lang");
      assert.match(await page.locator("h1").textContent(), /聯絡人健檢/);
      assert.equal(await page.evaluate(() => document.documentElement.lang), "zh-Hant-TW");
      assert.match(await page.locator('article[data-check="A3"] h3').textContent(), /重複/);
      await page.click("#lang");
      // 9. errors: xlsx, empty, missing Record ID / unsupported
      await upload(page, "book.xlsx");
      await page.waitForSelector("#error:not(.hidden)");
      assert.match(await page.locator("#error").textContent(), /Excel/);
      await upload(page, "empty.csv");
      await page.waitForFunction(() => /empty/.test(document.getElementById("error").textContent));
      // 10. zip upload works (HubSpot zips large exports)
      await upload(page, "contacts.zip");
      await page.waitForFunction(() => document.getElementById("error").classList.contains("hidden"));
      await waitResults(page);
      assert.equal(await page.locator("#findings article").count(), 6);
      // 11. missing columns → coverage banner + "not checked" KPI (UX P0-1)
      await upload(page, "missing.csv");
      await page.waitForSelector("#coverage:not(.hidden)");
      assert.match(await page.locator("#k-removable").textContent(), /not checked/);
      // 12. semicolon CSV
      await upload(page, "semicolon.csv");
      await page.waitForFunction(() => /2 contacts/.test(document.getElementById("file-status").textContent));
      // 13. drag and drop
      await page.evaluate((text) => {
        const dt = new DataTransfer();
        dt.items.add(new File([text], "dropped.csv", { type: "text/csv" }));
        document.getElementById("drop").dispatchEvent(new DragEvent("drop", { dataTransfer: dt, bubbles: true, cancelable: true }));
      }, fixture);
      await page.waitForFunction(() => /dropped\.csv · 3,061/.test(document.getElementById("file-status").textContent));
      // 14. compare with an earlier export
      await page.setInputFiles("#compare-file", join(dir, "contacts.csv"));
      await page.waitForSelector("#compare-out table");
      // 15. print view hides inputs
      await page.emulateMedia({ media: "print" });
      assert.equal(await page.locator("#step2").isHidden(), true);
      await page.emulateMedia({ media: "screen" });
      // 16. reload clears everything (nothing persisted)
      await page.reload();
      assert.equal(await page.locator("#results").isHidden(), true);
      assert.equal(await page.inputValue("#license"), "");
      assert.deepEqual(requests, [], "the page must not make network requests");
      assert.deepEqual(errors.filter((e) => !/Licensing is not configured/.test(e)), []);
    } finally { await browser.close(); }
  });

  test(`[${b}] mobile 390x844 and tablet 768x1024 have no horizontal overflow`, async () => {
    for (const viewport of [{ width: 390, height: 844 }, { width: 768, height: 1024 }]) {
      const { browser, page } = await open(b, viewport);
      try {
        await upload(page, "contacts.csv");
        await waitResults(page);
        const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        assert.ok(over <= 1, `${viewport.width}px: horizontal overflow ${over}px`);
      } finally { await browser.close(); }
    }
  });
}

after(() => {});
