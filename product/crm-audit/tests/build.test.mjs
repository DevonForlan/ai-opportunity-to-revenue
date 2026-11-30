import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, writeFileSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import vm from "node:vm";
import { build } from "../build.mjs";

const fixture = readFileSync(new URL("./fixtures/portal.csv", import.meta.url), "utf8");

async function tmpKeys() {
  const kp = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]);
  const dir = mkdtempSync(join(tmpdir(), "crm-audit-"));
  const pub = join(dir, "public.jwk.json"), priv = join(dir, "private.jwk.json");
  writeFileSync(pub, JSON.stringify(await crypto.subtle.exportKey("jwk", kp.publicKey)));
  writeFileSync(priv, JSON.stringify(await crypto.subtle.exportKey("jwk", kp.privateKey)));
  return { dir, pub, priv };
}

test("AC6 built page is self-contained: no network APIs, no external scripts/URLs, no storage", async () => {
  const { dir, pub } = await tmpKeys();
  const { out, licensing } = build({ publicKeyPath: pub, out: join(dir, "page.html") });
  assert.equal(licensing, true);
  const html = readFileSync(out, "utf8");
  for (const banned of ["fetch(", "XMLHttpRequest", "WebSocket", "sendBeacon", "<script src", "localStorage",
    "sessionStorage", "indexedDB", "import(", "http://", "https://"]) {
    assert.ok(!html.includes(banned), `found ${banned}`);
  }
  assert.match(html, /connect-src 'none'/);
  assert.ok(!html.includes('"d":'), "private key material leaked into the page");
  assert.match(html, /const SELF_TEST = null;/, "normal builds must not carry self-test data");
});

test("build refuses a private key", async () => {
  const { dir, priv } = await tmpKeys();
  assert.throws(() => build({ publicKeyPath: priv, out: join(dir, "x.html") }), /PRIVATE key/);
});

// --- UI smoke test with a minimal DOM stub (no browser available in CI) ---
function makeDom() {
  const els = new Map();
  const mk = (id = null) => {
    const el = { id, textContent: "", value: "", disabled: false, className: "", children: [], listeners: {},
      files: [], hidden: true,
      classList: { toggle(c, on) { if (c === "hidden") el.hidden = on; }, add() {}, remove() {} },
      addEventListener(t, f) { el.listeners[t] = f; }, replaceChildren() { el.children = []; },
      append(...c) { el.children.push(...c); }, appendChild(c) { el.children.push(c); }, remove() {}, click() {},
      focus() {} };
    return el;
  };
  const document = { getElementById: (id) => { if (!els.has(id)) els.set(id, mk(id)); return els.get(id); },
    createElement: () => mk(), body: mk() };
  return { document, els };
}

test("UI smoke: page script runs, renders results from a dropped file, gates the fix list", async () => {
  const { dir } = await tmpKeys();
  const { out } = build({ publicKeyPath: null, out: join(dir, "page.html") });
  const html = readFileSync(out, "utf8");
  const script = html.slice(html.lastIndexOf("<script>") + 8, html.lastIndexOf("</script>"));
  const { document, els } = makeDom();
  let readerText = null;
  class FileReader { readAsText() { this.result = readerText; this.onload(); } }
  const ctx = vm.createContext({ document, FileReader, URL, Blob, TextEncoder, TextDecoder, crypto, atob, btoa,
    setTimeout, console });
  vm.runInContext(script, ctx);
  assert.equal(els.get("ver").textContent, "0.1.0");
  readerText = fixture;
  els.get("price").value = "10";
  els.get("file").listeners.change({ target: { files: [{ size: fixture.length }] } });
  assert.equal(els.get("error").hidden, true, els.get("error").textContent);
  assert.equal(els.get("results").hidden, false);
  assert.match(els.get("k-score").textContent, /^\d+\/100$/);
  assert.ok(els.get("rows").children.length >= 5);
  assert.equal(els.get("dl-csv").disabled, true);
  assert.match(els.get("tier-msg").textContent, /Licensing is not configured/);
  // A file without a Record ID column shows a friendly error instead of crashing.
  readerText = "Email\na@b.co\n";
  els.get("file").listeners.change({ target: { files: [{ size: 10 }] } });
  assert.equal(els.get("error").hidden, false);
  assert.match(els.get("error").textContent, /Record ID/);
});
