# 05 Freelance Market Sampling (2026-11-11)

Labels: VERIFIED / PARTIALLY VERIFIED / UNVERIFIED / UNKNOWN. Data: `data/freelance_samples.csv`; sources: `_sources/freelance.md`.

## 1. Executive Summary

- 30 samples (target cap 30): nine VERIFIED (individual job pages, including a Confluent listing dated 2026-04-30, over 60 days old); 21 PARTIALLY VERIFIED (19 Freelancer list-level records + two RemoteOK API summaries; see CSV `detail_level`).
- 27 Freelancer.com, two RemoteOK, one Confluent forum. Platform coverage is extremely narrow (see §2).
- Many fields are UNKNOWN: client history, payment verification, and exact publication date were not visible on most pages.
- Key finding: publicly readable Freelancer projects generally have very low budgets (mostly USD 4–50/hr or average bids of USD 100–700 per project), often with 100–270 bids. This differs substantially from MongoDB/Kafka specialist consulting positioning (USD 90/hr in the Confluent post).
- Only high-value samples: Deploy Three Claude AI Agents (USD 5,000–10,000, payment verified, but only a one-line description, feasibility PARTIALLY VERIFIED); Scalability architecture assessment (INR 75,000–150,000); Confluent Kafka contract USD 90/hr (six months old).

## 2. Platform Accessibility (A Finding in Its Own Right)

| Platform | Result | Label |
|---|---|---|
| Upwork public job pages | All four URLs returned HTTP 403, fields unavailable. Search snippets showed Kafka/Data Engineer/MongoDB roles (e.g. Junior Data Engineer $5–10/hr, Kafka fixed $100), but were unverified and excluded from CSV | VERIFIED (403) / UNVERIFIED (snippet content) |
| Freelancer.com | Publicly readable without login; some "Private project" listings require login (two in api-integration list) | VERIFIED |
| RemoteOK | API readable, but mostly employment roles; salary often 0 | VERIFIED |
| WeWorkRemotely | Readable; all 34 DevOps listings were Full-Time, no contracts | VERIFIED |
| HN Ask HN: Freelancer? (2026-11-02, id 50338744) | Thread exists; comment-level search had zero hits, posts not obtained | VERIFIED (existence) / UNKNOWN (content) |
| Contra / Arc / Lemon.io / Toptal / Wellfound / PeoplePerHour / Guru | Not attempted (time constraints) | UNKNOWN |
| Taiwan platforms (104 outsourcing, Cakeresume, PRO360, etc.) | Not attempted | UNKNOWN |
| Fiverr | Search snippets only; gig pages not opened | UNVERIFIED |

## 3. Sample Quality Notes

- Freelancer pages showed both "Posted 1 minute ago" and "Active 57 yrs ago", potentially cache/rendering artifacts. Publication dates were marked approximately 2026-11-11 or UNKNOWN. "Ends in 6 days" suggests posting within the previous week (inference, not fact).
- List-level "Budget" is average bid, not the client's budget; individual pages contain client budget ranges.
- Content was paraphrased by a WebFetch summarization model, not raw HTML, so paraphrasing errors are possible.
- Localized amounts (INR/EUR) were not converted.
- Several high-risk or unsuitable projects (game APIs, automated government portal form filling, third-party credit-card account creation) were flagged or excluded.

## 4. Topic Distribution (30 CSV Records)

| Topic | Approximate Count | Observation |
|---|---|---|
| AI agent / Claude / MCP / LLM / RAG | 11 | Largest category, most intense competition (35–277 bids) |
| Scraping / API integration / Python automation | 6 | Low prices USD 9–228, race to the bottom |
| Kafka / ETL / data pipeline | 4 | Kafka BigQuery (INR 37,500–75,000); OCR+ETL (USD 8–15/hr) |
| MongoDB (primary skill) | 2 | Both app builds, not MongoDB specialist services |
| DevOps / migration / architecture | 5 | Nexus to JFrog migration only INR 1,500–12,500 |
| Other | 2 | Evaluation/red-team work |

## 5. Meaning of Fit Score

fit_score 1–5 is a subjective research assessment of budget reasonableness, scope clarity, Taiwan feasibility, AI assistance, and risk; not an objective metric. Taiwan eligible: except where US work authorization was expressly required (NO), all were marked LIKELY (no geographic restriction seen), not confirmed.

## 6. Typical Budget Ranges (Sourced Only)

| Range | Source | Label |
|---|---|---|
| Kafka/DB consulting contract USD 90/hr, 6+ months | Confluent forum 2026-04-30 | VERIFIED (single sample) |
| Data/OCR LLM pipeline USD 8–15/hr | Individual Freelancer page | VERIFIED |
| AI agent deployment USD 5,000–10,000 | Individual Freelancer page | VERIFIED (single sample) |
| Architecture assessment INR 75,000–150,000 | Individual Freelancer page | VERIFIED (single sample) |
| Scraper INR 12,500–37,500 | Individual Freelancer page | VERIFIED |
| Other average bids: see CSV | Freelancer list | PARTIALLY VERIFIED |

Sample too small to infer a market median.

## 7. Productized Service Evidence

| Service | Seller | Price | Deliverable | Timeline | Label |
|---|---|---|---|---|---|
| Database Health Audit (MongoDB single replica set or sharded cluster, 1–5 servers) | Percona | "starting from $11,400" | PDF report (health scorecard, configuration scorecard, impact/effort-ranked recommendations) + live session; review-only | 5–7 business days after kickoff | VERIFIED (undated page, (c) 2026). MongoDB node count inconsistent: 1–6 vs 1–5 |
| DB Health Check (not MongoDB-specific) | AVP Consulting | USD 490 one-time (first three customers free) | PDF (executive summary + technical deep dive), Critical/Warning/Advisory classification, 30-minute walkthrough | 2–3 business days | VERIFIED (pricing page); seller size/credibility UNKNOWN |
| Reliability Setup | AVP Consulting | from USD 3,500 | Assessment + HA design + phased implementation + runbook | 1–2 weeks | VERIFIED |
| DBA On-Demand | AVP Consulting | USD 1,200/mo or 2,200/mo | Monthly retainer | Approximately one-week onboarding | VERIFIED |
| Kafka Health Check package | Instaclustr | Not public | Configuration parameter review + topic scaling/performance audit | 1–2 weeks | PARTIALLY VERIFIED (2020/2025 PDF versions not opened, search snippets only) |
| Kafka architecture review | Nextbrick | Quote required | Fixed-scope project or monthly retainer | 2–4 weeks | UNVERIFIED (summary only) |
| MongoDB Health Check | Datavail / MongoDB official / Delbridge | No price found | Five-stage process (Datavail) | UNKNOWN | UNVERIFIED |
| RAG chatbot gig | Multiple Fiverr sellers | Approximately below USD 50 to USD 400; agency USD 2,000–3,000 / three weeks | Chatbot deployment, quote based on document volume | One day to three weeks | UNVERIFIED (pricing from search snippets, pages not opened) |
| Dedicated DB migration assessment package | -- | -- | -- | -- | UNKNOWN: AVP explicitly has no separate migration package; no other publicly priced offer found |
| Data pipeline audit / AI workflow package | -- | -- | -- | -- | UNKNOWN (not searched within time constraints; Freelancer had an n8n workflow seller self-promotion, no price) |

Observation: published MongoDB health-check prices span USD 490–11,400+ (approximately 23×), reflecting segmented buyers (small vs enterprise). Fixed-price audits commonly deliver a PDF report + walkthrough call, review-only, consistent with AI-assisted deliverables (inference).

## 8. Risks and Open Questions

1. Sample bias: predominantly Freelancer, not representative of Upwork/Toptal/Taiwan markets.
2. Upwork login/anti-scraping restrictions prevented verification of the most relevant Kafka/MongoDB jobs.
3. Many low-priced jobs (USD 4–26/hr) should not be used as pricing benchmarks.
4. Compliance: organizational policy prohibits entering customer personal data; confirm before taking work that no PDPA-regulated data will be handled.
5. No customers contacted, accounts created, or bids submitted.

## 9. Recommended Follow-up

- Test public Contra, Arc, Lemon.io, Toptal, and Taiwan platform pages (UNKNOWN entries).
- Manually log into Upwork to supplement client history and payment verification.
- Open Fiverr gig pages and Instaclustr PDFs to verify prices and scope.
