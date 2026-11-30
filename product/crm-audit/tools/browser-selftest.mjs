// Real-browser self-test (manual/CI with a local Chromium-based browser): builds a test page with the fixture
// and a freshly signed license, opens it via file:// in headless Edge/Chrome, and reads the result from the DOM.
// Usage: node tools/browser-selftest.mjs [path-to-msedge-or-chrome]
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { build } from "../build.mjs";
import { signLicense } from "../engine/license.js";

const candidates = [process.argv[2], "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files/Google/Chrome/Application/chrome.exe", "/usr/bin/chromium", "/usr/bin/google-chrome"].filter(Boolean);
const browser = candidates.find((p) => existsSync(p));
if (!browser) { console.error("No Chromium-based browser found; skipping."); process.exit(2); }

const dir = mkdtempSync(join(tmpdir(), "crm-audit-selftest-"));
const kp = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]);
const pubPath = join(dir, "pub.json");
writeFileSync(pubPath, JSON.stringify(await crypto.subtle.exportKey("jwk", kp.publicKey)));
const license = await signLicense({ v: 1, sub: "test", plan: "pro", exp: "2099-12-31" },
  await crypto.subtle.exportKey("jwk", kp.privateKey));
const csv = readFileSync(new URL("../tests/fixtures/portal.csv", import.meta.url), "utf8");
const { out } = build({ publicKeyPath: pubPath, out: join(dir, "page.html"), selfTest: { csv, license } });
const dom = execFileSync(browser, ["--headless", "--disable-gpu", "--no-first-run",
  `--user-data-dir=${join(dir, "profile")}`, "--virtual-time-budget=5000", "--dump-dom", pathToFileURL(out).href],
{ encoding: "utf8", maxBuffer: 64 * 1024 * 1024, timeout: 60000 });
const m = dom.match(/data-selftest="([^"]*)"/);
if (!m) { console.error("Self-test marker not found: the page script did not finish."); process.exit(1); }
const result = JSON.parse(m[1].replace(/&quot;/g, '"').replace(/&amp;/g, "&"));
console.log(JSON.stringify({ browser, ...result }, null, 1));
process.exit(result.licensed && result.rows >= 5 && result.csvEnabled ? 0 : 1);
