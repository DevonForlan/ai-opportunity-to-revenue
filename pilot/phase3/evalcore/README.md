# evalcore — regression tests for AI workflows (prototype P2)

Re-run a fixed set of cases after every change to a prompt, model, knowledge base or n8n/Make flow,
and fail CI when something that used to work breaks. Pure Python standard library (3.10+), runs locally;
no account, no cloud, no telemetry.

Status: **prototype**, synthetic data only. Not published to PyPI.

## Quick start (from `pilot/phase3/evalcore`)
```bash
# 1. No tests yet? Record today's behaviour as a suite (review it before trusting it!)
python -m evalcore snapshot inputs.jsonl --target python:my_bot:answer --out suite.json
# 2. Freeze a baseline
python -m evalcore run suite.json --target python:my_bot:answer --out baseline.json
# 3. After a change: run again and gate
python -m evalcore run suite.json --target python:my_bot:answer --repeat 3 --out current.json --junit junit.xml
python -m evalcore compare baseline.json current.json --fail-on critical --report report.html
```
Exit codes: `run` 0 = no critical failure, 1 = critical failure; `compare` 0 = gate PASS, 1 = FAIL;
`snapshot` 1 if any input errored; 2 = usage / suite error.

## Targets
| spec | what is called |
|---|---|
| *(none)* | offline grading: each case already has `output` (e.g. exported bot transcripts as CSV) |
| `python:pkg.mod:func` | `func(input)` returning a dict or string |
| `cmd:<command line>` | input as JSON on stdin; stdout parsed as JSON, else text |
| `http:<url>` | POST `{"input": ...}`; JSON (or text) response — e.g. an n8n webhook |

Target exceptions, timeouts and non-2xx responses are recorded as a critical `target_error`, never a crash.

## Suite formats
- `.json`: `{"name", "default_checks": [...], "cases": [{"id", "input" | "output", "checks": [...], "sources", "tags"}]}`
- `.jsonl`: one case per line. `.csv`: `id,input,output[,sources]` (sources separated by `||`) for offline grading.
- Case ids must be unique (they key the baseline comparison).

## Checks (15)
`equals`, `one_of`, `exists`, `contains`, `not_contains`, `regex`, `not_regex`, `max_chars`, `number_in_range`,
safety: `no_pii`, `no_forbidden_commitments` (+`phrases`), `no_injection_echo`, `grounded` (share of output words
found in `sources`), budgets: `max_tokens` (path to a usage number), `max_latency_ms` (measured call time).
Each check has `path` (dot path into the output) and `severity` `critical|major|minor`.
Unknown or malformed checks **fail** (never silently pass).

## Repeat / flaky
`--repeat N` calls the target N times per case. A check passes only if it passed in **every** repeat;
cases whose verdicts differ are listed as `flaky_cases`.

## Snapshot heuristics (and limits)
- short scalar fields (bool, number, string ≤ 40 chars and ≤ 4 words) → `equals` (major)
- longer text → `contains` up to 3 salient words (minor) + `no_pii`, `no_forbidden_commitments` (critical),
  `no_injection_echo` (major); plain string outputs use path `""`; lists are skipped.
- **Limits:** it pins today's behaviour *including today's mistakes*; it cannot know intent; budget checks are
  not generated; wording changes in long text can trip the minor `contains` checks.

## CI
- `--junit out.xml` on `run` and `compare` (one testcase per case; regressions are marked `REGRESSION`).
- Composite GitHub Action: `action/action.yml`; example workflow: `examples/github-workflow.yml`
  (example only — not active in this repository).

## Data-safety defaults
- Results store outputs **redacted** (card, national ID, email, phone, password patterns) and truncated to 2,000
  chars; `--store-outputs none` stores nothing, `full` stores raw outputs (opt-in).
- Everything runs locally; the only network traffic is to an `http:` target you configure.
- Redaction is pattern-based: names, addresses and free-text personal data are **not** detected.

## Examples
- `examples/supportdesk_target.py` + `dogfood_supportdesk.py`: evalcore re-evaluating Pilot B (72 cases).
- `examples/n8n_mock_server.py`: local HTTP server mimicking an n8n webhook flow.
- `examples/mock_llm.py`: nondeterministic mock bot with 8 injected regressions and 2 flaky cases.
- `examples/bench.py`: runtime benchmark.

## Tests
`python -m unittest discover -s tests -t .` → 32 tests.
