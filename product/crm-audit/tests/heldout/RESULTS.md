# Held-out acceptance suite — first-run result (recorded, not tuned)

- Date: 2026-11-30 (run started 2026-11-30T10:52:05Z)
- Command (from `product/crm-audit`): `node --test "tests/heldout/*.test.mjs"`
- Node: v24.18.0, Windows 11
- Suite written blind. Sources used: `web/i18n.js`, `research/phase4_launch/01_HUBSPOT_EXPORT_FORMAT.md`, `hubspot_schema.json`, `04_MULTI_CRM_EXPANSION.md`, `crm_export_schemas.json`, and the public export signatures only. No engine bodies, `web/app.js`, existing tests or fixtures were read. All data is synthetic (example.com, gmail.com placeholder local parts, fake names).
- Files: `helpers.mjs`, `hubspot.test.mjs`, `duplicates.test.mjs`, `mailchimp.test.mjs`, `generic_dates.test.mjs`, `savings.test.mjs`, `tier_security.test.mjs`, `compare.test.mjs`, `robustness.test.mjs`

## Totals (first run, raw)

| | Pass | Fail | Total |
|---|---|---|---|
| Tests | 103 | 8 | 111 |
| MUST tests | 62 | 5 | 67 |
| SHOULD tests | 40 | 3 | 43 |
| INFO tests | 1 | 0 | 1 |
| Assertions executed | 624 | 8 | 632 |

Assertions were counted with a wrapper around `node:assert/strict`. A test stops at its first failed assertion, so the assertions after it did not run (see the post-run notes). The per-file counts are: compare 16/0, duplicates 39/0, generic_dates 34/5, hubspot 103/1, mailchimp 30/2, tier_security 290/0 (the per-ID loops make this count high), savings 42/0, robustness 70/0.

Raw runner summary: `ℹ tests 111 · ℹ pass 103 · ℹ fail 8 · ℹ duration_ms 23150.77`
Performance: `200k rows (28.8 MB) audited in 5.20 s` (single run, Node 24, dev laptop).

## Failures

| # | Test (file) | Label | Expected | Observed | Severity | Likely category |
|---|---|---|---|---|---|---|
| 1 | generic A1 = Email Opt Out (1) or bounced, row-number IDs (generic_dates) | MUST | IDs as plain row numbers `1..7` or `2..8` | `row-1-2 … row-1-8` | Low | **Test bug / spec ambiguity.** The ID format is `row-<file>-<line>`. The rows behind those IDs are the correct ones (lines 2–8 = planted data rows 0–6). |
| 2 | generic A5 = missing owner (generic_dates) | SHOULD | `11,12` or `12,13` | `row-1-12, row-1-13` | Low | Test bug (same ID format). The rows are correct. |
| 3 | Zoho-style A1 + A2 (generic_dates) | MUST | A1 rows `0..2` as plain numbers | `row-1-2..row-1-4` | Low | Test bug (same ID format). The rows are correct. The A2 assertion did not run (see notes). |
| 4 | per-column D/M vs M/D, 年月日, ISO-with-zone → A2 (generic_dates) | MUST | rows `2,4,9,11` | `row-1-4, row-1-6, row-1-11, row-1-13` (= lines for rows 2,4,9,11) | Low | Test bug (same ID format). The date inference is correct for every planted case. |
| 5 | D/M-only Last Activity column read day-first (generic_dates) | MUST | row `2` | `row-1-4` (= line for row 2) | Low | Test bug (same ID format). The behaviour is correct. |
| 6 | value variants: `--` bounce reason must not count (hubspot) | SHOULD | A1 = 700,701,702,705,707 | also includes **703**, the row with `Email hard bounce reason = "--"` and unsub `False` | Medium | **Product defect (likely).** `--` is HubSpot's blank/false display label, and research 01 §8.7 recommends excluding it. A contact with no bounce is counted as billable-but-unreachable, which inflates A1 and the savings. Whether real exports ever put `--` in this enum is UNVERIFIED. |
| 7 | Mailchimp: unknown file status counted as billed and reported (mailchimp) | MUST | billed 560 (all 3 files unknown) | billed 510 | Low | **Test design bug.** The "neutral" files still had `UNSUB_TIME` / `CLEAN_TIME` columns, and the engine infers status from those columns. It recognised the cleaned file and excluded it from billing, which is reasonable. Files with no status signal are counted as billed and reported (see notes). |
| 8 | zip without CSV → `E_ZIP_NO_CSV` (mailchimp) | SHOULD | rejection `E_ZIP_NO_CSV` for a zip holding only `readme.txt` | resolves to `[{name:"readme.txt", text:"hello", …}]` | Low | **Spec ambiguity.** `.txt` entries are accepted as text tables. A zip with only `.png` does get `E_ZIP_NO_CSV`. The encrypted and truncated sub-assertions did not run in this test (see notes). |

**Summary:** Only one failure points to a likely product defect: #6, the `--` bounce reason. #8 is a spec question. The other six failures come from wrong test assumptions about the row-ID format and about Mailchimp status inference. Every planted behaviour behind them was correct. All other MUST areas passed on the first run: the HubSpot English view export, the "All properties" export (272 default columns, no A6 false positives), zh-TW and ja headers, pending "until next update" exclusion, A1–A6 exact IDs, duplicates (email, Gmail, suffix and CJK/JP variants, plus the planted non-duplicates), every savings tier case, invalid price, the free/paid boundary and leak check, fixCSV refusal, formula injection, no PII in the JSON or fix CSV, compareResults, the 200k-row run, and garbage input.

---

## Post-run notes (added after the first run; tests NOT modified)

These checks were run with a separate diagnostic script outside the suite (`scratchpad/postrun_diag.mjs`). They are not part of the recorded result.

- #3: the A2 assertion that did not run. Zoho-style A2 = `row-1-7..row-1-10`, which is planted rows 5–8 and correct.
- #4: the count assertion that did not run is 4, which matches the 4 inactive IDs above. The unreadable/no-date `data_issues` test passed separately.
- #7: with truly neutral files (no `UNSUB_TIME`/`CLEAN_TIME`), every row is counted as billed and `mailchimp_status_unknown` equals the row count. With status columns present, files are classified by content. Inferring from content is undocumented in i18n; consider stating it in the UI (`mc_note`).
- #8: the sub-assertions that did not run behave as expected. The encrypted zip gives `E_ZIP_ENCRYPTED` and the truncated zip gives `E_ZIP_DAMAGED`.
- #6: confirmed in isolation. A marketing contact whose only signal is `Email hard bounce reason = "--"` is counted in A1.
- The `applyTier` paid path got its license from `newLicensePayload` → `signLicense` → `verifyLicense` with a freshly generated WebCrypto key. The "valid license unlocks every ID" SHOULD test passed.
- Suggested follow-ups for the developer, to be judged by a human (this suite will not be re-tuned): (a) treat `--`, `false` and other blank-equivalents as "no bounce"; (b) document the `row-<file>-<line>` ID format in `ids_help_other` ("row numbers"); (c) decide whether `.txt` inside a zip should count as a CSV.

---

## Developer follow-up (added after the first run was recorded; the acceptance figure stays 103/111)

| # | Action | Kind |
|---|---|---|
| 6 | `--`, `---`, `(no value)` now count as "no bounce" (`engine/mapping.js` FALSE_WORDS) | **product fix** |
| 8 | `.txt` entries inside a .zip are no longer read as tables; only `.csv`/`.tsv` (`engine/files.js`) | **product decision** (spec ambiguity resolved) |
| 1–5 | `assertRowIds` helper taught the documented `row-<file>-<line>` ID format; asserted row sets unchanged | test-bug fix, marked in the file |
| 7 | "unknown status" test now uses files without UNSUB_TIME/CLEAN_TIME; expectations unchanged | test-bug fix, marked in the file |

After these changes: `node --test "tests/heldout/*.test.mjs"` → 111/111 pass (2026-11-30). This post-fix number is **not** independent evidence, since the product was changed after seeing these tests; the independent figure is the first run.
