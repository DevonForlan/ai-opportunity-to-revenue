> Status: DRAFT (launch checklist for v0.2, 2026-11-30).
> Needs human review: every item below is a human action. Agents must not do any of them without explicit authorisation (AGENTS.md rule 3: payments, account creation, contacting third parties, production deployment, merging to main).

# Launch checklist — Contact Audit v0.2

Order matters: items in **A** block a public launch. Stop conditions are in **E** and come from `research/phase4_launch/03_BUSINESS_MODEL_EVIDENCE.md` §4 (which extends `research/phase3_product/09_GO_TO_MARKET.md` §9).

## A. Must do before any public launch

### A1. Name and trademark
- [ ] Choose the product name. "Contact Audit" is a working title only.
- [ ] Trademark search in the markets you'll sell to (e.g. USPTO TESS, EUIPO eSearch, Taiwan TIPO) and a plain web/app-store search for the same or confusingly similar names in CRM/data-quality tools.
- [ ] Confirm the name and domain don't contain "HubSpot" or "Mailchimp" as a brand element. Use "for HubSpot" only as a descriptor; never their logos.
- [ ] Decision recorded in `research/CURRENT_STATUS.md`.

### A2. Seller entity and tax
- [ ] Decide who sells: individual (sole proprietor) or a company. Fill `{SELLER_NAME}` / `{SELLER_ADDRESS}`.
- [ ] Get tax advice on selling digital goods internationally from Taiwan (or wherever the seller is registered): income tax, business registration, VAT/GST on digital services to EU/UK/AU buyers, US sales tax.
- [ ] Confirm the seller isn't bound by any agreement that restricts selling this product or claims rights in it (IP assignment, non-compete).

### A3. Payment platform and merchant of record
- [ ] Choose a payment platform. A **merchant of record** (MoR) handles VAT/sales tax collection and remittance; a plain payment processor leaves that to you. Compare at least two options on: supported seller country, fees, payout currency, license-key delivery, refunds/chargebacks, tax handling. (No platform was researched in this repo — fees and terms are UNKNOWN.)
- [ ] Create the account (human only). Fill `{PAYMENT_PROVIDER}` and `{BUY_URL}`.
- [ ] Decide how license keys are delivered: manual issue with `tools/issue-license.mjs` at first, or automated via the platform. Keep the private key **outside the repo**, encrypted, with an offline backup (`05_SECURITY_REVIEW.md` S-08) — losing it means no new keys can be issued.
- [ ] Decide the refund policy → `{REFUND_POLICY}`. Until decided, no page promises refunds. Add refunded order references to `REVOKED_SUBS` in the next release.
- [ ] Decide the license term → `{LICENSE_TERM}` (e.g. 12 months for the same account, per 03 H4).

### A4. Domain, hosting and release
- [ ] Register `{DOMAIN}` (after A1).
- [ ] Choose a static host. Record what it logs and for how long → `site/privacy.html` §3.
- [ ] Serve HTTP headers: CSP incl. `frame-ancestors 'none'`, HSTS, `X-Content-Type-Options: nosniff` (`05` S-03). Enable 2FA on the hosting and domain accounts (`05` S-11).
- [ ] Rebuild `dist/crm-audit.html` **with the production public key** — the release gate in `tests/security/build-and-secrets.test.mjs` must pass (`05` S-09, launch blocker).
- [ ] Publish the SHA-256 of each released `crm-audit.html` on the site (`05` S-11) and encourage "download and open offline".
- [ ] **Buy link vs. test conflict:** `tests/security/csp.test.mjs` forbids any `href` to `http(s)://` in `site/index.html`. The draft keeps the external `{BUY_URL}` only on `site/pricing.html`. Keep it that way, or have a human change the test deliberately.
- [ ] Copy `dist/crm-audit.html` next to `site/*.html` so the relative link `crm-audit.html` works.
- [ ] Replace every placeholder: `{PRICE_PRO}`, `{PRICE_AGENCY}`, `{BUY_URL}`, `{SELLER_NAME}`, `{SELLER_ADDRESS}`, `{SUPPORT_EMAIL}`, `{DOMAIN}`, `{PAYMENT_PROVIDER}`, `{HOSTING_PROVIDER}`, `{LICENSE_TERM}`, `{REFUND_POLICY}`, `{LIABILITY_CAP}`, `{GOVERNING_LAW}`, `{VENUE}`, `{EFFECTIVE_DATE}`, `{LAST_UPDATED}`, `{RETENTION_PERIOD}`. Search the site for `{` , `[DECISION NEEDED]` and `[CHECK` — none may remain.
- [ ] Also set the app's price/buy URL via the build's product config so the app and site show the same price (06 P2-7).

### A5. Support
- [ ] Create `{SUPPORT_EMAIL}` on the product domain. Auto-reply asks people **not** to attach contact files.
- [ ] Write 3 canned replies: lost key, key rejected, "not checked" / column missing.

### A6. Legal review
- [ ] Lawyer reviews `site/terms.html` and `site/privacy.html` (both marked DRAFT — not legal advice): liability cap, governing law, consumer refund rights, controller/processor position for the files users process locally, GDPR and Taiwan PDPA applicability, payment-provider data flows.
- [ ] Remove the red DRAFT banners only after review.

### A7. Real-export validation (the most important technical gap)
No real HubSpot or Mailchimp export has ever been seen (`01_HUBSPOT_EXPORT_FORMAT.md` header note; `04` §5).
- [ ] Human creates a **free HubSpot account** with personal credentials (not a company account) and adds ~5 **fake** contacts (including one unsubscribed, one with an invalid email, two duplicates).
- [ ] Export with English headers and with 繁體中文 headers; CSV and XLSX; "All properties on records". Save to `product/crm-audit/tests/fixtures/real/` (fake data only).
- [ ] Close the 7 unknowns in `01` §9: date string/timezone, BOM/line endings, zh-TW header strings, `True`/`true`/`Yes`, Contact owner format, multi-email format, default file format.
- [ ] Walk through every HubSpot path in `site/guide.html` and `06_UX_REVIEW.md` §3. Confirm or correct: merge duplicates path, filtering by Record ID, archiving properties, re-import by Record ID. Only then may the guide name those buttons.
- [ ] Mailchimp: export a test audience (human's own, fake contacts, **not** committed if it contains real people) to confirm zip file names, `Email Address` vs `EMAIL` header, date format, encoding (`04` §5.1). Also confirm the export menu path — `web/i18n.js` says "Audience > All contacts", while `04` cites "Audience > Export audience > Export CSV".
- [ ] Log every new source in `research/16_SOURCE_LOG.md`, including the three HubSpot KB URLs flagged in `06` §3.

### A8. Quality checks still open
- [ ] Capacity numbers on the site ("tested up to 1,000,000 rows in Chrome; recommended up to ~500,000 rows / ~100 MB") — confirm against TEST_RESULTS, then remove `[CHECK TEST_RESULTS]`.
- [ ] Test in real **Safari on macOS** (only WebKit has been tested). Until then, keep the FAQ wording.
- [ ] One full screen-reader pass (NVDA or VoiceOver), upload → results (`06` §5).
- [ ] Check the synthetic sample's email domains before offering `portal.csv` for download (it uses domains like `example0.com`, which — unlike `example.com` — are not reserved).
- [ ] Re-read every official page linked in `marketing/seo-article-0*.md` on the publish date.

## B. Launch (after A)
- [ ] Merge the launch PR (human). Deploy (human).
- [ ] Set up Google Search Console for `{DOMAIN}` and submit the sitemap (`marketing/seo-keyword-plan.md` §5).
- [ ] Publish articles 01–03 (after re-checking sources).
- [ ] Record the demo with synthetic data (`marketing/demo-script.md`).
- [ ] Announce only through channels the human chooses and posts personally. Agents do not post, comment or email.

## C. Price test (hypotheses from `03` §3 — not promises)
| Period | Single account | Agency 10-pack | Pass signal | Fail signal |
|---|---|---|---|---|
| Days 1–30 | US$49 one-time (H1) | US$199 (H3) | ≥300 landing visitors and ≥1 payment, or ≥2% of free users click "Get a license" | ≥300 visitors, 0 payments, and ≥3 people say HubSpot's Clean up contacts is enough |
| Days 31–60 | US$99 (H2) | US$199 | Payments at US$99 ≥ half of the US$49 period | 0 payments at US$99 while US$49 had ≥2 |
- [ ] Label prices "being tested" on the site during the test.
- [ ] Measure clicks on "Get a license" via the payment platform's checkout views — **do not add analytics to the site or app** (breaks the privacy promise and fails `csp.test.mjs`).
- [ ] H6 (privacy as a reason to buy): ask buyers one optional question in the receipt email; count unprompted mentions.

## D. Not in scope for this launch
- HubSpot App Marketplace (needs OAuth + 3 active installs — `marketing/marketplace-listing-draft.md` §1).
- Monthly agency subscription (H5 — removed, `03` §3).
- Done-for-you cleanup service (`03` §2 — conflicts with policy; needs separate authorisation and legal advice).

## E. Stop conditions (from `03` §4)
1. **Before launch:** no public launch until A7 (one real HubSpot export) is done. Features depending on unverified HubSpot import flows must not be described on the site.
2. **Day 30:** fewer than 300 landing visitors → it's a traffic problem. Don't change price, don't add features.
3. **Day 60:** ≥300 visitors and **0 payments** → stop or pivot. Candidates: (a) agency white-label report only (H3); (b) stop productising, keep as portfolio.
4. **Day 90:** fewer than 3 paying customers → stop new feature development.
5. No new differentiation features beyond those already built until D1/D2/D3/D5 are done (03 §4.5) — traffic, not features, is the likely bottleneck.
6. Update these judgments only on new evidence: real payments, de-identified user quotes, or openable public pages. Search snippets count as PARTIALLY VERIFIED only.
