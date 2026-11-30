// SEC: Content-Security-Policy and "no network" promise of the built single-file page.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { read, buildHtml, scriptOf } from "./_helpers.mjs";

const cspOf = (html) => {
  const m = html.match(/<meta\s+http-equiv="Content-Security-Policy"\s+content="([^"]*)"/i);
  assert.ok(m, "no CSP meta tag");
  return Object.fromEntries(m[1].split(";").map((d) => d.trim()).filter(Boolean)
    .map((d) => { const [k, ...v] = d.split(/\s+/); return [k.toLowerCase(), v]; }));
};

test("CSP meta is present and precedes every script, style, link and base element", async () => {
  const { html } = await buildHtml();
  const cspAt = html.search(/<meta\s+http-equiv="Content-Security-Policy"/i);
  const first = Math.min(...[/<script/i, /<style/i, /<link/i, /<base/i].map((re) => {
    const i = html.search(re); return i < 0 ? Infinity : i; }));
  assert.ok(cspAt >= 0 && cspAt < first, "CSP meta must come before the first resource-bearing element");
  assert.equal((html.match(/Content-Security-Policy/gi) || []).length, 1, "exactly one CSP");
});

test("CSP blocks every fetch directive and form submission", async () => {
  const csp = cspOf((await buildHtml()).html);
  assert.deepEqual(csp["default-src"], ["'none'"]);
  assert.deepEqual(csp["connect-src"], ["'none'"]);
  assert.deepEqual(csp["form-action"], ["'none'"], "form-action does not fall back to default-src");
  assert.deepEqual(csp["img-src"], ["data:"]);
  for (const d of ["object-src", "frame-src", "child-src", "worker-src", "font-src", "media-src", "manifest-src"])
    assert.ok(!(d in csp) || csp[d].join(" ") === "'none'", `${d} must not be loosened`);
});

// DEFECT (low): base-uri is a document directive and does NOT fall back to default-src.
test("CSP sets base-uri 'none' (does not inherit from default-src)", async () => {
  const csp = cspOf((await buildHtml()).html);
  assert.deepEqual(csp["base-uri"], ["'none'"], "missing base-uri 'none'");
});

// DEFECT (low, defence in depth): 'unsafe-inline' also allows injected inline handlers / javascript: URLs.
// The page has exactly one inline script, so a build-time sha256 hash is a drop-in replacement.
test("script-src pins the single inline script by hash instead of 'unsafe-inline'", async () => {
  const { html } = await buildHtml();
  const csp = cspOf(html);
  assert.ok(!csp["script-src"].includes("'unsafe-inline'"), "script-src still allows 'unsafe-inline'");
  const hash = createHash("sha256").update(scriptOf(html), "utf8").digest("base64");
  assert.ok(csp["script-src"].includes(`'sha256-${hash}'`), "script-src should carry the script's sha256");
});

test("no network-capable code or external references anywhere in the built page", async () => {
  const { html } = await buildHtml();
  const banned = ["fetch(", "XMLHttpRequest", "WebSocket", "EventSource", "sendBeacon", "RTCPeerConnection",
    "new Worker", "SharedWorker", "serviceWorker", "window.open", "location", "import(", "importScripts",
    "http://", "https://", "//cdn", "<link", "<iframe", "<frame", "<object", "<embed", "<form", "<a ", "<img",
    "<meta http-equiv=\"refresh\"", "@import", "localStorage", "sessionStorage", "indexedDB",
    "document.cookie", "postMessage", "BroadcastChannel"];
  for (const b of banned) assert.ok(!html.includes(b), `found ${b}`);
  assert.ok(!/<base[\s>]/i.test(html), "found <base>");
  assert.ok(!/\burl\(/i.test(html), "found CSS url()");
});

test("inline script cannot break out of its <script> element", async () => {
  const script = scriptOf((await buildHtml()).html);
  assert.ok(!/<\/script/i.test(script));
  assert.ok(!/<!--/.test(script), "'<!--' inside a script can switch the tokenizer into double-escaped state");
  assert.ok(!/<script/i.test(script));
});

test("landing page loads no third-party resources (privacy promise / no trackers)", () => {
  const site = read("site/index.html");
  assert.ok(!/<script/i.test(site), "landing page has scripts (analytics would contradict the privacy copy)");
  assert.ok(!/(src|href)\s*=\s*["']?(https?:)?\/\//i.test(site), "landing page references an external origin");
  assert.ok(!/@import|url\(/i.test(site));
});
