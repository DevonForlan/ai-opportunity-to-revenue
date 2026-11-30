> Status: DRAFT (HubSpot App Marketplace listing, 2026-11-30). Not submitted; not eligible today (see §1).
> Needs human review: this is for a future OAuth-based v1.x. Do not create a developer account, app or listing without explicit authorisation (AGENTS.md rule 3).

# HubSpot App Marketplace listing — draft for a future v1.x

## 1. Eligibility gap (read first)

The current product (v0.2) **cannot be listed** on the HubSpot App Marketplace.

| Requirement | Current product | Evidence |
|---|---|---|
| App must authenticate with HubSpot via **OAuth** | v0.2 is a single offline HTML file. It never connects to HubSpot; the user uploads an export file to their own browser. | `research/phase3_product/09_GO_TO_MARKET.md` §6 (labelled VERIFIED there, official docs) |
| At least **3 active installs** from accounts not affiliated with the developer, with successful API activity in the last 30 days | Zero installs possible without an OAuth app. Chicken-and-egg: customers first, then listing. | 09 §6 (VERIFIED); `research/phase3_product/02_martech_sources.csv` S30 — developers.hubspot.com "app-marketplace-listing-requirements" — "Min 3 active installs; manual review ~10 business days" (**PARTIALLY VERIFIED**, search snippet). The two research files label this differently; re-read the official page before planning. |
| Terms of service URL, privacy policy URL, support contact, pricing consistent with the website | Drafts exist (`site/terms.html`, `site/privacy.html`), not lawyer-reviewed; support email and pricing undecided | 09 §6 |
| Manual review by HubSpot | — | 09 §6; S30 |
| Security questionnaire / minimal scopes | — | `02_COMPETITIVE_DIFFERENTIATION.md` N6 (PARTIALLY VERIFIED) |
| Revenue share / listing fee | UNKNOWN | Phase 3 02 §(marketplaces): "抽成 UNKNOWN" |

**What a listable v1.x would need (INFERENCE, not a plan commitment):**
- An OAuth app with read-only CRM contact scopes, and a server (or serverless function) to hold tokens — which **changes the privacy story**: data would flow from HubSpot to our code. The offline file-based version should remain available, and the listing must describe data access honestly.
- Three real, unaffiliated customers using it first.
- `02_COMPETITIVE_DIFFERENTIATION.md` §A.1 shows every competing Marketplace app already uses OAuth with shared access; being one more OAuth app removes the main difference. Re-evaluate whether a listing is worth it after the stop rules in `03_BUSINESS_MODEL_EVIDENCE.md` §4 have been applied.

### Mailchimp integrations directory
Feasibility is **UNKNOWN**. Research found Mailchimp listing pages for third-party tools (ZeroBounce, EmailVerify.io — `04_MULTI_CRM_EXPANSION.md` §2, PARTIALLY VERIFIED search summaries), but **no research has been done on Mailchimp's requirements for being listed** (API/OAuth requirement, review process, fees). A file-based tool may not qualify. Research this before any submission.

---

## 2. Listing copy (for a future OAuth v1.x)

Field names follow common Marketplace listing structure; confirm the actual form fields when a developer account exists.

**App name:** `{PRODUCT_NAME}` *(working title "Contact Audit"; trademark search pending — must not contain "HubSpot" as a brand element; "for HubSpot" descriptor only if HubSpot's listing guidelines allow it)*

**Tagline (≤ 100 chars):**
Find marketing contacts you pay for but can't email — plus duplicates and data gaps.

**Short description:**
A read-only audit of your contacts. See billed marketing contacts who unsubscribed or bounced, inactive contacts, duplicates and where they came from, invalid or role addresses, missing lifecycle stage or owner, and unused custom properties — with an estimate of the tier you'd need after cleanup.

**Long description:**
Contact Audit checks your HubSpot contacts and tells you what to clean up first, and why.

- **Contacts you pay for that can't receive email** — marketing contacts who unsubscribed from all email, hard-bounced, or were quarantined or marked invalid.
- **Tier estimate** — enter your price per block and block size; see your tier now, the tier after cleanup and your headroom. Savings can only be realised at renewal.
- **Duplicates and their source** — email matches including Gmail dot and +tag variants; name + company matches including Chinese and Japanese company suffixes; which record source the extra copies came from.
- **Inactive contacts** — no engagement in a period you choose; unreadable dates are skipped, not guessed.
- **Data gaps** — missing lifecycle stage or owner; custom properties almost never filled.
- **Before / after comparison** and a **printable report** for clients or managers.
- **Read-only.** The app never changes your records. You act using HubSpot's own tools, such as Clean up contacts.

Results are estimates; review before changing records.

**Features (bullet list for the listing):**
1. Six contact checks in one report
2. Tier-aware saving estimate (block size and price you enter)
3. Duplicate groups with record source breakdown
4. "Not checked" instead of zero when data is missing
5. Before/after comparison
6. Printable report with client name
7. English and Traditional Chinese interface

**Pricing (placeholders — price not decided):**
| Plan | Price | Notes |
|---|---|---|
| Free | $0 | Counts per check, up to 10 example IDs |
| Full report | `{PRICE_PRO}` one-time per account | Every ID, fix list, action files |
| Agency pack | `{PRICE_AGENCY}` one-time, 10 accounts | Honour-based |
*Marketplace pricing must match the website (09 §6). Whether one-time pricing is allowed in the listing format: UNKNOWN.*

**Data access:**
- **Current v0.2: none — file based.** The tool doesn't connect to HubSpot. Users export a CSV and open it in a browser page that is blocked from making network requests.
- **Future v1.x (if built):** read-only OAuth scopes for contacts `{SCOPES — DECISION NEEDED}`. State plainly: what is read, where it is processed, whether anything is stored, and for how long. Do not reuse the "your file never leaves your computer" copy for the OAuth version unless it is still true.

**Categories (suggested):** Data management / Data quality *(confirm available categories)*

**Support:** `{SUPPORT_EMAIL}` · Documentation: `{DOMAIN}/guide.html` · Terms: `{DOMAIN}/terms.html` · Privacy: `{DOMAIN}/privacy.html` · Support languages: English, 繁體中文

**Screenshots (synthetic data only):** summary cards; tier estimate; A3 duplicate groups with record source; "not checked" coverage banner; printable report. No real customer data, no HubSpot logos.

**Disclaimer line:** Built by `{SELLER_NAME}`. Not built by HubSpot.
