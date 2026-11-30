// Shared helpers for the Phase 4A security tests (not a test file itself).
import { readFileSync, writeFileSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";
import { build } from "../../build.mjs";

export const ROOT = fileURLToPath(new URL("../../", import.meta.url));
export const REPO_ROOT = fileURLToPath(new URL("../../../../", import.meta.url));
export const read = (rel) => readFileSync(join(ROOT, rel), "utf8");
export const fixture = read("tests/fixtures/portal.csv");

export async function tmpKeys() {
  const kp = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]);
  const dir = mkdtempSync(join(tmpdir(), "crm-audit-sec-"));
  const pubJwk = await crypto.subtle.exportKey("jwk", kp.publicKey);
  const privJwk = await crypto.subtle.exportKey("jwk", kp.privateKey);
  const pub = join(dir, "public.jwk.json");
  writeFileSync(pub, JSON.stringify(pubJwk));
  return { dir, pub, pubJwk, privJwk };
}

export async function buildHtml({ withKey = true } = {}) {
  const keys = await tmpKeys();
  const { out } = build({ publicKeyPath: withKey ? keys.pub : null, out: join(keys.dir, "page.html") });
  return { html: readFileSync(out, "utf8"), ...keys };
}

export const scriptOf = (html) => html.slice(html.lastIndexOf("<script>") + 8, html.lastIndexOf("</script>"));

// Minimal DOM stub that THROWS if any HTML-parsing sink is used, so a test proves values are only ever
// inserted as text. Every element is recorded so tests can inspect what was rendered.
export function makeStrictDom() {
  const els = new Map();
  const all = [];
  const sinkHits = [];
  const mk = (id = null, tag = "div") => {
    const el = { id, tag, textContent: "", value: "", disabled: false, className: "", children: [], listeners: {},
      files: [], hidden: true, attrs: {},
      classList: { toggle(c, on) { if (c === "hidden") el.hidden = on; }, add() {}, remove() {} },
      addEventListener(t, f) { el.listeners[t] = f; }, replaceChildren() { el.children = []; },
      append(...c) { el.children.push(...c); }, appendChild(c) { el.children.push(c); }, remove() {}, click() {},
      focus() {}, setAttribute(k, v) { el.attrs[k] = String(v); },
      insertAdjacentHTML() { sinkHits.push("insertAdjacentHTML"); throw new Error("insertAdjacentHTML used"); } };
    for (const sink of ["innerHTML", "outerHTML"]) {
      Object.defineProperty(el, sink, { get() { return ""; },
        set() { sinkHits.push(sink); throw new Error(`${sink} assignment`); } });
    }
    all.push(el);
    return el;
  };
  const document = {
    getElementById: (id) => { if (!els.has(id)) els.set(id, mk(id)); return els.get(id); },
    createElement: (tag) => mk(null, tag), body: mk("body"),
    write() { sinkHits.push("document.write"); throw new Error("document.write used"); },
  };
  return { document, els, all, sinkHits };
}

export function runPage(html, dom) {
  let readerText = null;
  class FileReader { readAsText() { this.result = readerText; this.onload(); } }
  const created = [];
  const ctx = vm.createContext({ document: dom.document, FileReader, Blob,
    URL: { createObjectURL: (b) => { created.push(b); return "blob:x"; }, revokeObjectURL() {} },
    TextEncoder, TextDecoder, crypto, atob, btoa, setTimeout, console });
  vm.runInContext(scriptOf(html), ctx);
  return {
    drop(text) { readerText = text; dom.els.get("file").listeners.change({ target: { files: [{ size: text.length }] } }); },
    blobs: created,
  };
}

// Flatten every string rendered into the stub DOM (textContent + appended text nodes).
export function renderedText(dom) {
  const out = [];
  const walk = (n) => {
    if (typeof n === "string") { out.push(n); return; }
    if (!n || typeof n !== "object") return;
    out.push(n.textContent || "");
    for (const c of n.children || []) walk(c);
  };
  for (const el of dom.all) walk(el);
  return out.join("\n");
}
