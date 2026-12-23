# 09 Cost Model

**Limitation:** Official prices were not individually verified at this stage. The table describes only the cost structure; entries without an official source remain **UNKNOWN**, with no invented estimates. Verify official pricing in the next step.

| Item | Minimal | Practical | Scale |
|---|---|---|---|
| Claude / ChatGPT (Codex) subscription | Already held (user's current status UNKNOWN) | UNKNOWN | UNKNOWN |
| GitHub / Actions | Free tier (usage limits not checked), UNKNOWN | UNKNOWN | UNKNOWN |
| Database | Local SQLite: $0 (structural fact) | Same | Hosted Postgres UNKNOWN |
| Scheduling | Local Task Scheduler: $0 | GitHub Actions cron UNKNOWN | VPS UNKNOWN |
| LLM API | Subscription CLI, API $0 | UNKNOWN | UNKNOWN |
| Search / Scraping / Proxy / Apify | Not used (official APIs, `gh`, RSS only) | UNKNOWN | UNKNOWN |
| Domain/Email/Monitoring | Not required | UNKNOWN | UNKNOWN |

**Structural conclusion (not a pricing estimate):** The Minimal plan can approach $0 incremental cash cost (SQLite + `gh` + local scheduling + existing subscriptions). Its main cost is **human time**, not infrastructure. No evidence supports the need for the Scale plan.
