# 08 Automation Feasibility

Automation percentages are **qualitative ranges** (no measurements yet; measure during the experiment). Human authorization is mandatory where marked as required (brief item 34).

| Stage | Automation | Human Required | Risk |
|---|---|---|---|
| Opportunity discovery | 80–90% (public API/RSS sources) | Configure sources | Source failures (Algora decline, Upwork 403) |
| Filtering | 70–80% | Calibrate rules | Many spam/farm accounts (approximately 72–87% of bounty search results suspected to be farms) |
| Verification | 40–60% | Human authorization and judgment of payment evidence | Most critical and hardest to automate |
| Technical analysis | 70% | Review | Low |
| Effort estimation | 50% | Judgment | Inaccurate estimates |
| ROI estimation | 60% | Supply probabilities (UNKNOWN if no data) | False precision |
| Proposal generation | 80% | Review drafts | Platform anti-spam enforcement |
| Coding / Testing / Docs | 60–80% | Review | Client environment differences |
| PR generation | 70% | Human authorization to send third-party PRs | Perception of AI spam (onyx#2281, 10+ AI PRs) |
| Submission / Application | 0% (recommended) | Entirely human, authorization required | **Account suspension (most ToS UNVERIFIED)** |
| Client communication / Negotiation | ≤20% | Human, authorization required | Trust |
| Contract / Identity / Payment | 0% | Human, authorization required | Law/tax |
| Revenue accounting | 70% | Confirm receipt | Low |

**Assessment:** Automation should stop at discovery → verification → scoring → task package generation; human approval follows. Full automatic submission is not justified (ToS risk, external actions, and limited conversion evidence).
