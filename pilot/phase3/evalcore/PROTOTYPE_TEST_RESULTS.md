# P2 prototype test results (evalcore, items E1–E7)

Date: 2026-11-30. Machine: the developer's Windows laptop, Python 3 stdlib only. All data synthetic.

| Item | Result |
|---|---|
| Tests | **32 pass** (14 original + 18 new), ~3 s |
| E3 snapshot | Works for dict and plain-string outputs; a re-run on the same target passes 100%; on a regressed target the gate FAILs; target errors during snapshot are recorded and the case skipped |
| E4 JUnit | Valid XML from `run` and `compare`; target errors become `<error>`, regressions are marked `REGRESSION` |
| E5 GitHub Action | `action/action.yml` (composite) + `examples/github-workflow.yml`. **Not executed on GitHub Actions** — only checked statically by a test |
| E6 budgets | `max_tokens` and `max_latency_ms` (measured per call; offline grading fails with a stated reason) |
| E7a dogfood Pilot B | evalcore vs `eval/run_eval.py`: DEV outcome accuracy **1.000 vs 1.000**, HELDOUT **0.833 vs 0.833**; critical failures **H16, H24** = Pilot B's 2 false auto-drafts. Match is exact |
| E7b n8n webhook mock | `http:` target against a local server; the "broken" deployment (adds a refund promise) is caught as 1 critical regression on the right case only |
| E7c mock LLM | 8/8 injected regressions caught (100%), 0 false alarms on stable cases; flaky cases flagged with repeat=5: **m07, m23 = exactly the 2 seeded flaky cases** |
| Runtime | 1,000 cases × 6 checks, local python target: **0.066–0.072 s** (3 runs, ~14,000 cases/s); 10,000 cases: 0.64 s. Spec (< 5 s) met by a wide margin. LLM-backed targets are dominated by the model's latency, which this does not measure |
| Failure modes | Target exception, unreachable HTTP target, non-JSON output, malformed suite (duplicate ids, bad JSONL), unknown/malformed check → recorded or exit code 2; no crash in any tested case |
| Data safety | Stored outputs redacted by default (card number not present in results — tested) |

## Honest caveats / spec items not fully met
1. **Default gate is lenient.** With `--fail-on critical`, only 3 of the 8 injected regressions fail the job
   (2 refund promises + PII echo). The other 5 (wrong route, token blow-up, slow call, dropped fact, injection
   echo = major/minor) are **reported** as regressions but don't fail CI unless `--fail-on any`. Teams must
   choose severities deliberately.
2. The catch rate is measured on regressions **I injected myself**, designed to hit existing checks. Real
   regressions that no check covers will not be caught; the 100% says the gate works, not that the suite is complete.
3. Snapshot `contains` anchors are word-based; legitimate rephrasing of long answers will trip them (minor severity).
4. The GitHub Action has not been run on GitHub (no workflow added to this repo by design).
5. Redaction is regex-based (no names or addresses).
6. The dogfood wrapper creates a fresh pipeline per case; it matched `run_eval.py` because message ids are unique
   (checked in `dogfood_supportdesk.py`).
