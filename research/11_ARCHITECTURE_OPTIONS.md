# 11 Architecture Options

| Stage | Existing Coverage | Recommendation |
|---|---|---|
| Collectors / Normalization / Dedup | radar (12 collectors, Opportunity model, URL fingerprint, VERIFIED in 02) | **Reuse/Fork** Reddit/HN/Opire/Superteam; exclude LinkedIn/InfoJobs/Windows launcher |
| Evidence verification | None (radar lacks payment evidence verification; TIP guesses) | **Build**, adopting idea-hunt-skill's kill-gates / Proof-of-Wallet |
| Scoring | radar uses keyword-based scoring | Build (see 12) |
| Human approval | None | Build (one approve/reject CLI command is sufficient) |
| Codex/Claude task generation | Shipwright (heavy, Claude Code only) | Use workflow as reference only; create a Markdown task template |
| Submission / Revenue ledger | None | Build (one SQLite table) |
| Taiwan sources | None | Add the PCC government procurement API (openfunltd/pcc.g0v.ronny.tw; usability requires testing, UNKNOWN) |

## Options
- A. Fork and modify all of radar: approximately one-third Brazil-specific coupling, one author, 0 stars → maintenance risk.
- B. Build from scratch: duplicates collectors.
- **C. Hybrid (selected):** Copy only radar's model/collector base/a few collectors (MIT), and build the rest.

Not needed: multi-agent, vector DB, K8s, event bus, ML ranking.
