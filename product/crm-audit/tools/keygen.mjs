// Seller-side: create the license signing key pair.
// Usage: node tools/keygen.mjs <directory OUTSIDE this repository>
// Writes private.jwk.json (keep secret, back it up) and public.jwk.json (copy to config/ for builds).
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, join, relative, resolve, isAbsolute } from "node:path";
import { fileURLToPath } from "node:url";

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..", "..");
const target = process.argv[2];
if (!target) { console.error("usage: node tools/keygen.mjs <dir outside the repo>"); process.exit(2); }
const dir = resolve(target);
const rel = relative(repoRoot, dir);
if (!rel.startsWith("..") && !isAbsolute(rel)) {
  console.error(`Refusing to write a private key inside the repository (${repoRoot}).`); process.exit(2);
}
if (existsSync(join(dir, "private.jwk.json"))) { console.error("private.jwk.json already exists; not overwriting."); process.exit(2); }
mkdirSync(dir, { recursive: true });
const kp = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]);
writeFileSync(join(dir, "private.jwk.json"), JSON.stringify(await crypto.subtle.exportKey("jwk", kp.privateKey)), { mode: 0o600 });
writeFileSync(join(dir, "public.jwk.json"), JSON.stringify(await crypto.subtle.exportKey("jwk", kp.publicKey)));
console.log(`Wrote ${dir}/private.jwk.json (SECRET) and public.jwk.json. Copy ONLY public.jwk.json to product/crm-audit/config/.`);
