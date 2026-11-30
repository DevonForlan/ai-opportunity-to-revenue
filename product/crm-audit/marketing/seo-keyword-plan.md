> Status: DRAFT (v0.2 SEO keyword plan, 2026-11-30). Not published.
> Needs human review: search volumes and difficulty are UNKNOWN — no paid SEO tools, no Search Console data. Validate after launch (§5).

# SEO keyword plan — Contact Audit

Extends `research/phase3_product/09_GO_TO_MARKET.md` §4 (article topics 1–5); does not replace it.
Article 01 (`seo-article-01-draft.md`) already exists; this plan adds 02–09.

## 0. What we know and don't know

| Item | Status |
|---|---|
| Monthly search volume for any keyword below | **UNKNOWN** — no keyword tool (Ahrefs, Semrush, Google Keyword Planner) was used; Keyword Planner needs a Google Ads account (account creation needs human authorisation) |
| Keyword difficulty / competing pages | **UNKNOWN** — not measured |
| Whether these problems are searched for at all | **PARTIALLY VERIFIED** indirectly: HubSpot Community threads on marketing-contact billing and duplicates exist (`research/phase4_launch/02_COMPETITIVE_DIFFERENTIATION.md` §B, N1–N3); agencies publish articles on cutting marketing-contact cost (Avidly, same file) |
| Whether SEO can drive traffic within the 30/60-day stop rules in `03_BUSINESS_MODEL_EVIDENCE.md` §4 | **UNKNOWN**, and probably not by itself — SEO usually takes months (09 §4). Treat SEO as a slow channel next to direct launch posts. |

Keywords below are **hypotheses written from the product's problem space and HubSpot/Mailchimp help-article vocabulary**, not measured demand.

## 1. Keyword clusters

Intent codes: **I** = informational (how/why), **C** = commercial investigation (tool/compare), **T** = transactional (use/buy now), **N** = navigational (looking for a HubSpot/Mailchimp page — we should not try to rank for these).

### C1 — HubSpot marketing contacts cost (core money message)
| Keyword (hypothesis) | Intent | Notes |
|---|---|---|
| hubspot marketing contacts cost / pricing | I/C | Competes with HubSpot's own pricing pages; we answer the "how to lower it" angle |
| reduce hubspot marketing contacts | I | Best fit for the A1 + tier message |
| hubspot marketing contact tiers / blocks | I | Article 03 |
| hubspot marketing contacts billing renewal downgrade | I | "Why didn't my bill drop?" — tier only lowers at renewal (VERIFIED) |
| hubspot marketing contacts over limit / automatically upgraded | I | Billing KB: one contact over triggers upgrade (VERIFIED) |
| hubspot contact tier calculator | C/T | Matches the tier estimate feature |

### C2 — Set non-marketing / clean up
| Keyword | Intent | Notes |
|---|---|---|
| hubspot set contacts as non-marketing | I (partly N) | HubSpot KB will rank first; our angle: which contacts to pick, and when it takes effect |
| hubspot clean up contacts tool | N/I | Be honest: recommend HubSpot's tool for the action step |
| hubspot unsubscribed contacts still marketing contacts | I | A1 |
| hubspot hard bounced contacts marketing contact | I | A1 |
| hubspot marketing contact until next update | I | Explains "pending" contacts not counted twice |

### C3 — HubSpot duplicate contacts
| Keyword | Intent | Notes |
|---|---|---|
| hubspot duplicate contacts | I/C | Crowded: Koalify, Dedupely, Insycle (02 §A.1). We position as diagnosis + source of duplicates, not merging |
| hubspot duplicates keep coming back / find source of duplicates | I | Community pain N3 (VERIFIED quotes in 02) |
| hubspot duplicate contacts gmail dots plus | I | Niche, product-specific angle |
| find duplicate contacts in csv | C/T | Generic CSV users |

### C4 — Mailchimp unsubscribed billing
| Keyword | Intent | Notes |
|---|---|---|
| mailchimp charging for unsubscribed contacts | I | Article 02; Mailchimp help states unsubscribed count (VERIFIED) |
| mailchimp unsubscribed contacts count toward plan | I | Article 02 |
| mailchimp archive vs delete contacts | I | Archive stops billing (VERIFIED) |
| reduce mailchimp bill / mailchimp contact count too high | I/C | |
| mailchimp audience cleanup | I/C | |

### C5 — CRM data quality audit
| Keyword | Intent | Notes |
|---|---|---|
| crm data quality audit | I/C | Broad; agencies sell manual audits (US$975+, 02 §A.4) |
| hubspot data audit checklist / hubspot portal audit | I/C | Agency audience; Portal-iQ and agencies compete |
| contact database health check | C | |
| crm data audit template | C | Could pair with the printable report |

### C6 — CRM migration validation
| Keyword | Intent | Notes |
|---|---|---|
| crm migration validation / data migration checklist | I | Demand for a *tool* is unproven (04 §3: no paying evidence) |
| compare two csv files contacts | C/T | Matches before/after comparison |
| verify data after hubspot migration | I | |

### C7 — 繁體中文（zh-TW）
| 關鍵字（假設） | 意圖 | 備註 |
|---|---|---|
| HubSpot 行銷聯絡人 費用 | I | 09 §4 主題 4 |
| HubSpot 非行銷聯絡人 設定 | I | HubSpot 繁中 KB 用語為「非行銷聯絡人」（PARTIALLY VERIFIED，KB 機器翻譯） |
| HubSpot 重複聯絡人 合併 | I | 合併路徑 UNVERIFIED，文章只能寫原則 |
| HubSpot 匯出 聯絡人 CSV | I | 欄位標題語言提醒（P0-3） |
| Mailchimp 退訂 計費 / Mailchimp 聯絡人 費用 | I | |
| CRM 資料清理 / CRM 資料品質 | I/C | |
| CRM 搬遷 資料驗證 | I | |

Taiwan demand for HubSpot topics is **UNKNOWN** (02 §C D7). Publish one zh-TW article first and measure before writing more.

## 2. Page mapping

| Page | Primary cluster | Primary query (hypothesis) | Status |
|---|---|---|---|
| `site/index.html` | C1 + brand | find contacts you pay for but can't email | Draft |
| `site/guide.html` | C2, export how-to | hubspot export contacts csv all properties | Draft |
| `site/pricing.html` | brand / T | — | Draft |
| `site/faq.html` | long tail (privacy, file size) | — | Draft |
| `marketing/seo-article-01-draft.md` | C2 | hubspot marketing contacts you can't email | Draft (phase 3) |
| `marketing/seo-article-02-mailchimp-unsubscribed-billing.md` | C4 | mailchimp unsubscribed contacts billing | Draft (this round) |
| `marketing/seo-article-03-hubspot-marketing-contact-tiers.md` | C1 | hubspot marketing contact tiers | Draft (this round) |
| `marketing/zh-TW/landing-copy.md` → future `site/zh-TW/` | C7 | HubSpot 行銷聯絡人 費用 | Copy only |
| Articles 04–09 | see §3 | | Briefs only |

Do not create pages that target navigational queries (e.g. "hubspot login", "mailchimp pricing") — we can't and shouldn't outrank the vendor.

## 3. Article briefs (8)

Rules for every article: every factual claim about HubSpot or Mailchimp links to an official help/pricing page already logged in research (`01`, `02`, `04`, `06`); no invented numbers, no customer stories, no accuracy %; product mention only at the end; "Not affiliated with HubSpot / Mailchimp" footer.

### Brief 02 — Mailchimp unsubscribed billing (written: `seo-article-02-…`)
- **Query:** mailchimp charging for unsubscribed contacts · **Intent:** I · **Reader:** small-business owner or marketer on a Mailchimp paid plan.
- **Angle:** what counts toward the contact total, archive vs. keep, how to size the cleanup from an export.
- **Sources:** about-mailchimp-pricing-plans, mailchimp-pricing-tiers, archive-unarchive-contacts, view-export-contacts, remove-inactive-contacts (PARTIALLY).

### Brief 03 — HubSpot marketing contact tiers (written: `seo-article-03-…`)
- **Query:** hubspot marketing contact tiers · **Intent:** I · **Reader:** HubSpot admin / marketing ops.
- **Angle:** why removing contacts may save nothing until you cross a block boundary, and only at renewal.
- **Sources:** understand-marketing-contacts-billing, set-contacts-as-non-marketing, marketing-contacts, hubspot.com/pricing/marketing, hubspot.com/marketing-contacts (PARTIALLY), legacy pricing page, Product & Services Catalog.

### Brief 04 — HubSpot duplicates that keep coming back
- **Query:** hubspot duplicates keep coming back · **Intent:** I.
- **Outline:** why one-off merging isn't enough (cite Community threads in 02 §B N3 as user quotes, ≤25 words); find the record source; Gmail dots / +tags; name + company with suffixes; review by eye; then merge in HubSpot (no button names until verified in a real account).
- **Product tie-in:** A3 + "where the extra copies came from".
- **Gap:** HubSpot merge path is UNVERIFIED (06 §3).

### Brief 05 — Which columns to export from HubSpot for a data audit
- **Query:** hubspot export contacts all properties · **Intent:** I.
- **Outline:** export dialog options (VERIFIED, export-records KB); header language default = account language; >2 MB CSV arrives zipped; column list per check; don't re-save in Excel.
- **Sources:** export-records, Exports API guide.

### Brief 06 — (繁中) HubSpot 行銷聯絡人費用怎麼省：台灣團隊的清理流程
- **查詢：** HubSpot 行銷聯絡人 費用 · **意圖：** I。
- **大綱：** 什麼是行銷聯絡人；超出一位就升級、期中不降級（VERIFIED）；匯出時欄位標題語言選 English；用 Clean up contacts 設為非行銷（VERIFIED 路徑）；Big5／Excel 另存的亂碼問題。
- **來源：** 同 Brief 03，加 export-records。HubSpot 繁中 KB 是機器翻譯，只引用英文版。

### Brief 07 — Why this audit runs entirely in your browser (privacy engineering)
- **Query:** offline csv tool privacy / audit crm data without uploading · **Intent:** I/C · **Reader:** technical buyer, IT reviewer.
- **Outline:** CSP `connect-src 'none'`; how to verify in DevTools Network tab; what CSP can't stop (extensions, top-level navigation — from `05_SECURITY_REVIEW.md` §2.1); license key offline verification (ECDSA, no PII in key).
- **Caveat:** privacy as a purchase reason is unproven (02 §C D6, H6 in 03) — keep as a trust article, not the main pitch.

### Brief 08 — CRM migration: how to check the data actually landed
- **Query:** verify data after crm migration · **Intent:** I.
- **Outline:** record counts before/after; email set differences; field fill rates; duplicates introduced by the import; the before/after comparison feature.
- **Sources:** HubSpot blog crm-data-migration (PARTIALLY VERIFIED, search summary only) — re-read before writing. No claims about migration tools' accuracy.

### Brief 09 — CRM data quality audit checklist (agency angle)
- **Query:** hubspot data audit checklist · **Intent:** I/C · **Reader:** agency consultant.
- **Outline:** six checks as a checklist; what to hand to a client; what a file-based audit can't see (workflows, integrations, settings — be explicit); printable report with "Report for".
- **Caveat:** agency willingness to pay is unproven (03 H3).

## 4. On-page basics (for all pages)
- One H1 per page containing the primary query wording in natural language.
- `<title>` ≤ 60 characters, `<meta description>` ≤ 155 characters, no keyword stuffing.
- Internal links: every article → guide.html (how to export) and index.html (run the audit).
- No third-party scripts on the site (enforced by `tests/security/csp.test.mjs` for `site/index.html`).
- `hreflang` pairs once zh-TW pages exist.

## 5. How to validate after launch
1. **Google Search Console** (human creates/verifies the property for `{DOMAIN}`; AGENTS.md: account creation needs authorisation). After 4–8 weeks, export Queries → impressions, clicks, average position per page. This is the first real search-volume evidence; log it in `research/16_SOURCE_LOG.md`.
2. **Bing Webmaster Tools** — optional second source.
3. Decision rules (proposal, to align with 03 §4):
   - A cluster with **zero impressions after 8 weeks** on a published article → stop writing more in that cluster.
   - A cluster whose pages get impressions but low CTR → rewrite titles/descriptions before writing new articles.
   - Count only landing visits that reach the audit page; the audit itself has no analytics by design, so conversion is measured only through purchases.
4. Optional, needs human authorisation: Google Keyword Planner (requires a Google Ads account) for rough volume ranges before writing briefs 04–09.
