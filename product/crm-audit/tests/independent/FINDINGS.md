# Independent QA findings (held-out suite, 2026-11-30)

The suite was written by a separate QA subagent from the PRD and public function signatures only; it did not
read the engine bodies. **Initial run: 219 tests, 190 pass, 29 fail (8 MUST, 21 SHOULD).**
Status after fixes is recorded in `research/phase4_launch/07_QA_FIX_LOG.md`.

| # | Test | Observed vs expected (initial run) | Severity | Category | Suggested fix |
|---|---|---|---|---|---|
| 1 | 7 unambiguous non-ISO date formats (SHOULD) | `parseDate` returns null (`2024/1/15`, `2024年1月15日`, `15/01/2024`, `01/15/2024`, `15.01.2024`, `Jan 15, 2024` …) | high (with #2) | false negative | Parse Y/M/D with `/` `.` 年月日 and month names; D/M vs M/D only when one part > 12 |
| 2 | Recent engagement in unparsable format (SHOULD) | Flagged inactive via create-date fallback | high | false positive | If any engagement value fails to parse, exclude from A2 and count as not evaluated |
| 3 | Exactly 365 days is inactive (spec ambiguity) | Not inactive | low | spec ambiguity | Use `>=` |
| 4 | Unparsable create date noted (MUST) | `data_issues` empty | medium | silent false negative | Count create-date parse failures |
| 5 | No dates at all noted (SHOULD) | No note | medium | silent false negative | Same as #4 |
| 6 | ISO date `.123+08:00` (MUST) | Milliseconds dropped | low | accuracy | Keep the fraction |
| 7–9 | Semicolon/tab files (SHOULD) | Throws "No Record ID" | medium | UX / false negative | Detect delimiter from header line |
| 10 | UTF-16 file (MUST readable / SHOULD message) | "No Record ID" | medium | UX-message | Detect NUL / U+FFFD and ask for CSV UTF-8 |
| 11 | Header-only file score (SHOULD) | 100 | low | UX | null when 0 contacts |
| 12 | A6 with 0 contacts (SHOULD) | Every column flagged | low | false positive | A6 not_evaluated when 0 rows |
| 13–14 | License with no / unparsable `exp` (MUST) | Accepted | medium | security (fails open) | Require valid `YYYY-MM-DD` exp |
| 15 | Negative price (MUST) | Saving -0.01 | medium | input validation | Reject negative / non-finite |
| 16 | `Infinity` price (MUST) | Savings object with nulls | low | UX | Same as #15 |
| 17–18 | Full-width `＝＋－＠` (SHOULD) | Not neutralised | low (Excel behaviour unverified) | security | NFKC before formula guard |
| 19 | Non-numeric / HTML Record ID (SHOULD) | Accepted silently | low | defence in depth | Note non-numeric IDs |
| 20–23 | Duplicates: CJK full name in one column, middle initial, 株式会社 vs short name, （株） (SHOULD) | Not grouped | low | false negative | Concatenate CJK names; strip middle initials; strip 株式会社/（株）/㈱ |

**Passed initially:** free tier never leaks > 10 IDs in any nested field and `fixCSV` refuses free; no names, emails or
phones in any output; ASCII formula-injection characters neutralised; tampered / swapped / wrong-key / expired /
malformed / very long license keys rejected; Gmail + NFKC email normalisation, NFC/NFD, swapped 姓/名, main company
suffixes and all false-positive traps correct; all 75 value-interpretation tests; no CSV input crashed; 100k rows ≈ 1.9 s.

**Not covered by this suite:** UI escaping (covered by tests/security and the browser E2E), browser file-encoding
detection, build hygiene (AC6, covered by tests/build.test.mjs).
