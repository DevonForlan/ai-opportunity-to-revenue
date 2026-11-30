# Contact Audit for HubSpot (working name) — MVP v0.1

In-browser health audit of a HubSpot contacts CSV export. One self-contained HTML file; no network, no storage.
Not affiliated with HubSpot.

```bash
cd product/crm-audit
npm test                      # 12 tests: parity with Python reference, CSV edge cases, perf, license, build hygiene, UI smoke
npm run build                 # -> dist/crm-audit.html (licensing off unless config/public.jwk.json exists)
npm run selftest:browser      # real headless Edge/Chrome via file:// (fixture + signed test license)
npm run fixtures              # regenerate parity fixtures from pilot/phase3/crm_audit (Python)
```

Seller tools (keys must live OUTSIDE the repo):
```bash
node tools/keygen.mjs D:/secure/crm-audit-keys          # once; copy ONLY public.jwk.json to config/
node tools/issue-license.mjs D:/secure/crm-audit-keys/private.jwk.json buyer@example.com pro 2027-12-31
```

Docs: `docs/PRD.md` (scope + acceptance criteria), `docs/ARCHITECTURE.md`, `TEST_RESULTS.md`.
Go-to-market plan: `research/phase3_product/09_GO_TO_MARKET.md`. Landing draft: `site/index.html`.
