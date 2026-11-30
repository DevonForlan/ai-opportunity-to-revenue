// SEC: build hygiene, self-test hook, private-key handling, supply chain, release gate.
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { build } from "../../build.mjs";
import { read, ROOT, REPO_ROOT, buildHtml } from "./_helpers.mjs";

const dist = () => read("dist/crm-audit.html");

test("committed dist is byte-identical to a fresh build of the reviewed source (no hand edits)", () => {
  const out = join(mkdtempSync(join(tmpdir(), "crm-audit-")), "page.html");
  const pk = existsSync(join(ROOT, "config", "public.jwk.json")) ? join(ROOT, "config", "public.jwk.json") : null;
  build({ publicKeyPath: pk, out });
  assert.equal(readFileSync(out, "utf8"), dist());
});

test("self-test hook is dormant in normal builds and the dist (no embedded CSV or license)", async () => {
  for (const html of [dist(), (await buildHtml()).html]) {
    assert.match(html, /const SELF_TEST = null;/);
    assert.equal((html.match(/const SELF_TEST = /g) || []).length, 1);
  }
});

test("self-test JSON cannot break out of the script element", () => {
  const out = join(mkdtempSync(join(tmpdir(), "crm-audit-")), "page.html");
  build({ out, selfTest: { csv: "Record ID\n</script><script>alert(1)</script>\n", license: "<!--" } });
  const html = readFileSync(out, "utf8");
  assert.equal((html.match(/<\/script>/g) || []).length, 1);
});

test("no private key material (JWK 'd') in dist or a key-enabled build", async () => {
  for (const html of [dist(), (await buildHtml()).html]) assert.ok(!/"d"\s*:/.test(html));
});

// RELEASE GATE. The committed dist/ is a PREVIEW build (licensing off: the seller key pair does not exist yet and
// only a human may create it). tools/release.mjs runs this suite with RELEASE=1 against the release artifact and
// refuses to package without a public key. Phase 4 change: was failing unconditionally on the preview dist.
test("release gate: release artifact ships with a public key embedded (licensing on)", (t) => {
  if (process.env.RELEASE !== "1") { t.skip("preview build; enforced by tools/release.mjs (RELEASE=1)"); return; }
  const html = readFileSync(process.env.RELEASE_ARTIFACT || join(ROOT, "dist", "crm-audit.html"), "utf8");
  assert.ok(!/const PUBLIC_KEY_JWK = null;/.test(html), "release artifact was built without a public key");
});

test("keygen refuses to write a private key inside the repository", () => {
  const target = join(ROOT, "tmp-keygen-should-not-exist");
  const res = spawnSync(process.execPath, [join(ROOT, "tools", "keygen.mjs"), target], { encoding: "utf8" });
  assert.equal(res.status, 2, res.stderr);
  assert.ok(!existsSync(target));
});

// DEFECT (low): only product/crm-audit/.gitignore ignores *private*.json / *.pem. A key saved anywhere else in
// the repo (e.g. repo-root keys/) is not ignored, and issue-license.mjs accepts any path.
test("private key file names are git-ignored everywhere in the repository", (t) => {
  const git = spawnSync("git", ["--version"]);
  if (git.status !== 0) { t.skip("git not available"); return; }
  for (const p of ["private.jwk.json", "keys/private.jwk.json", "pilot/private.jwk.json", "license-signing.pem",
    "product/crm-audit/config/private.jwk.json"]) {
    const r = spawnSync("git", ["-C", REPO_ROOT, "check-ignore", "-q", "--no-index", p]);
    assert.equal(r.status, 0, `${p} is NOT git-ignored`);
  }
});

test("supply chain: zero runtime dependencies; dev tooling is lockfile-pinned; build reads only engine/ and web/", () => {
  const pkg = JSON.parse(read("package.json"));
  for (const k of ["dependencies", "optionalDependencies", "peerDependencies", "bundleDependencies"])
    assert.ok(!pkg[k] || Object.keys(pkg[k]).length === 0, `${k} present (would be a runtime dependency)`);
  if (pkg.devDependencies && Object.keys(pkg.devDependencies).length) {
    assert.ok(existsSync(join(ROOT, "package-lock.json")), "devDependencies without a package-lock.json (unpinned)");
    const lock = JSON.parse(read("package-lock.json"));
    for (const [path, meta] of Object.entries(lock.packages || {}))
      if (path) assert.ok(meta.integrity || meta.link, `${path} has no integrity hash in the lockfile`);
  }
  for (const s of ["preinstall", "install", "postinstall", "prepare"]) assert.ok(!pkg.scripts?.[s], `${s} script`);
  assert.equal(pkg.private, true);
  const src = read("build.mjs");
  assert.ok(!/node_modules|require\(|from\s+["'](?!node:|\.)/.test(src.replace(/^import .* from "node:[^"]+";$/gm, "")),
    "build.mjs pulls in a third-party module");
});
