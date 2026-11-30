// Release packaging (local; publishes nothing). Builds the licensed single-file app, runs every Node test suite plus
// the release gate against the artifact, and writes release/<version>/ with the HTML, SHA256SUMS and notes.
// Usage: node tools/release.mjs --public-key <public.jwk.json> [--product config/product.json] [--skip-e2e]
// The private key is never needed (and is refused). Deployment is a separate, human step (docs/OPERATIONS.md).
import { readFileSync, writeFileSync, mkdirSync, existsSync, copyFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { build } from "../build.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const opt = (n) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : null; };
const fail = (m) => { console.error("RELEASE BLOCKED: " + m); process.exit(1); };

const pub = opt("--public-key");
if (!pub || !existsSync(pub)) fail("--public-key <public.jwk.json> is required (licensing must be on in a release).");
const version = JSON.parse(readFileSync(join(root, "package.json"), "utf8")).version;
const changelog = readFileSync(join(root, "CHANGELOG.md"), "utf8");
if (!changelog.includes(`## ${version}`)) fail(`CHANGELOG.md has no "## ${version}" section.`);
const product = opt("--product") || join(root, "config", "product.json");
if (!existsSync(product)) console.warn("warning: no product.json — the page will say licenses are not on sale yet.");

const outDir = join(root, "release", version);
mkdirSync(outDir, { recursive: true });
const artifact = join(outDir, `crm-audit-${version}.html`);
const res = build({ publicKeyPath: pub, out: artifact, product: existsSync(product) ? product : null });
if (!res.licensing) fail("build has no public key");

const run = (label, cmd, cmdArgs, env = {}) => {
  console.log(`\n== ${label}`);
  // npm needs a shell on Windows (npm.cmd); node must NOT go through one ("C:\Program Files\..." has a space).
  const r = spawnSync(cmd, cmdArgs, { cwd: root, stdio: "inherit", env: { ...process.env, ...env },
    shell: process.platform === "win32" && cmd === "npm" });
  if (r.status !== 0) fail(`${label} failed`);
};
run("Node test suites", "npm", ["test"]);
run("Release gate", process.execPath, ["--test", "tests/security/build-and-secrets.test.mjs"], { RELEASE: "1", RELEASE_ARTIFACT: artifact });
if (!args.includes("--skip-e2e")) run("Real-browser E2E", "npm", ["run", "test:e2e"]);

const sha = createHash("sha256").update(readFileSync(artifact)).digest("hex");
writeFileSync(join(outDir, "SHA256SUMS"), `${sha}  crm-audit-${version}.html\n`);
const section = changelog.split(/\n## /).find((s) => s.startsWith(version)) || "";
writeFileSync(join(outDir, "RELEASE_NOTES.md"), `# Contact Audit ${version}\n\nSHA-256: ${sha}\n\n## ${section.trim()}\n`);
copyFileSync(pub, join(outDir, "public.jwk.json"));
console.log(`\nRelease ${version} packaged in ${outDir}\n  ${artifact}\n  sha256 ${sha}\nNothing was uploaded. Follow docs/OPERATIONS.md to deploy.`);
