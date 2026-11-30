// Build dist/crm-audit.html: one self-contained file (engine + UI inlined, no imports, no network).
// Usage: node build.mjs [--public-key path/to/public.jwk.json] [--out dist/crm-audit.html]
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = dirname(fileURLToPath(import.meta.url));
const arg = (name) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : null; };

export function build({ publicKeyPath = null, out = join(root, "dist", "crm-audit.html"), selfTest = null } = {}) {
  const parts = ["engine/csv.js", "engine/mapping.js", "engine/audit.js", "engine/license.js", "web/app.js"]
    .map((p) => readFileSync(join(root, p), "utf8")
      .replace(/^import .*$/gm, "")
      .replace(/^export (?=(const|function|async function|let|class) )/gm, ""));
  let jwk = null;
  if (publicKeyPath) {
    jwk = JSON.parse(readFileSync(publicKeyPath, "utf8"));
    if (jwk.d) throw new Error("Refusing to build with a PRIVATE key (field 'd' present). Use the public key.");
    jwk = { kty: jwk.kty, crv: jwk.crv, x: jwk.x, y: jwk.y };
  }
  const code = parts.join("\n");
  if (/<\/script/i.test(code)) throw new Error("Inlined code contains '</script' and would break the page");
  // SELF_TEST is only defined (non-null) in test builds; JSON is escaped so it cannot close the <script>.
  const selfTestJson = JSON.stringify(selfTest).replace(/</g, "\\u003c");
  const script = `<script>\n(() => {\n"use strict";\nconst PUBLIC_KEY_JWK = ${JSON.stringify(jwk)};\n` +
    `const SELF_TEST = ${selfTestJson};\n` + code + "\n})();\n</script>";
  const html = readFileSync(join(root, "web", "index.html"), "utf8").replace("<!--APP-->", () => script);
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, html, "utf8");
  return { out, bytes: Buffer.byteLength(html), licensing: !!jwk };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const pk = arg("--public-key") || (existsSync(join(root, "config", "public.jwk.json")) ? join(root, "config", "public.jwk.json") : null);
  const res = build({ publicKeyPath: pk, out: arg("--out") || undefined });
  console.log(`built ${res.out} (${res.bytes} bytes, licensing ${res.licensing ? "on" : "off"})`);
}
