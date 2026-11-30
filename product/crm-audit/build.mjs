// Build dist/crm-audit.html: one self-contained file (engine + UI inlined, no imports, no network).
// Usage: node build.mjs [--public-key path/to/public.jwk.json] [--out dist/crm-audit.html]
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";

const root = dirname(fileURLToPath(import.meta.url));
const arg = (name) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : null; };
const VERSION = JSON.parse(readFileSync(join(root, "package.json"), "utf8")).version;

// product: path to a product.json (default config/product.json if present); pass null to ignore it.
export function build({ publicKeyPath = null, out = join(root, "dist", "crm-audit.html"), selfTest = null,
  product = undefined } = {}) {
  const parts = ["engine/csv.js", "engine/dates.js", "engine/hubspot_labels.js", "engine/mapping.js", "engine/files.js", "engine/audit.js",
    "engine/license.js", "web/i18n.js", "web/app.js"]
    .map((p) => readFileSync(join(root, p), "utf8")
      .replace(/^import .*$/gm, "")
      .replace(/^export \{[^}]*\};?\s*$/gm, "")
      .replace(/^export (?=(const|function|async function|let|class) )/gm, ""));
  let jwk = null;
  if (publicKeyPath) {
    jwk = JSON.parse(readFileSync(publicKeyPath, "utf8"));
    if (jwk.d) throw new Error("Refusing to build with a PRIVATE key (field 'd' present). Use the public key.");
    jwk = { kty: jwk.kty, crv: jwk.crv, x: jwk.x, y: jwk.y };
  }
  // Browsers normalise CR/CRLF to LF in script text before checking the CSP hash, so the build must hash (and emit)
  // LF-only code; a CRLF source file would otherwise silently block the whole app.
  const code = parts.join("\n").replace(/\r\n?/g, "\n");
  if (/<\/script/i.test(code)) throw new Error("Inlined code contains '</script' and would break the page");
  // Public product settings (price shown, purchase URL). Never secrets. Optional file.
  const productPath = product === undefined ? join(root, "config", "product.json") : product;
  const productCfg = productPath && existsSync(productPath) ? JSON.parse(readFileSync(productPath, "utf8")) : {};
  const PRODUCT = { price_display: productCfg.price_display || null, buy_url: productCfg.buy_url || null };
  // SELF_TEST is only defined (non-null) in test builds; JSON is escaped so it cannot close the <script>.
  const esc = (v) => JSON.stringify(v).replace(/</g, "\\u003c");
  const body = `\n(() => {\n"use strict";\nconst PUBLIC_KEY_JWK = ${esc(jwk)};\nconst PRODUCT = ${esc(PRODUCT)};\n` +
    `const SELF_TEST = ${esc(selfTest)};\nconst BUILD_INFO = ${esc({ version: VERSION })};\n` + code + "\n})();\n";
  // CSP: allow exactly this inline script by hash instead of 'unsafe-inline'.
  const hash = createHash("sha256").update(body, "utf8").digest("base64");
  const html = readFileSync(join(root, "web", "index.html"), "utf8")
    .replace("__SCRIPT_SRC__", `'sha256-${hash}'`)
    .replace("<!--APP-->", () => `<script>${body}</script>`);
  if (html.includes("__SCRIPT_SRC__")) throw new Error("CSP placeholder not replaced");
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, html, "utf8");
  return { out, bytes: Buffer.byteLength(html), licensing: !!jwk, sha256: createHash("sha256").update(html).digest("hex") };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const pk = arg("--public-key") || (existsSync(join(root, "config", "public.jwk.json")) ? join(root, "config", "public.jwk.json") : null);
  const res = build({ publicKeyPath: pk, out: arg("--out") || undefined });
  console.log(`built ${res.out} (${res.bytes} bytes, licensing ${res.licensing ? "on" : "off"})`);
}
