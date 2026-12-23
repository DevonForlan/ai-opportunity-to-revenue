# 13 MVP Proposal

**Decision: Hybrid.**

```
Collectors (GitHub issues via gh, Opire, Superteam, HN, Reddit, Freelancer public pages, PCC procurement [pending verification])
 → SQLite (opportunity, evidence, decision, revenue)
 → verify.py (gate + manually supplement evidence fields)
 → score.py (v0 from 12)
 → report.md (daily)
 → manual approve (CLI)
 → task.md generator (for Codex/Claude)
 → submissions tracking → revenue ledger
```

Technology: Python + SQLite + CLI + Markdown/CSV. No dashboard (use report.md first).

**Key point:** The MVP's primary value is not finding bounties (04 shows an extremely thin bounty pool), but **managing the sales funnel and evidence for productized DB/Data services** (sources can expand to procurement, forums, HN Freelancer, etc.). Stop if the number of verified and actionable opportunities from these sources falls below the threshold within seven days (see 15).
