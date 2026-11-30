# crm_audit (prototype P1)

Local, privacy-preserving health audit for a HubSpot-shaped CRM export. Stdlib Python 3.10+, no network.

```bash
cd pilot/phase3/crm_audit
python -m crm_audit synth portal.json --contacts 5000          # synthetic portal + portal.truth.json
python -m crm_audit audit portal.json --as-of 2026-11-30 --price-per-1000 10 \
       --html report.html --json result.json --fix-csv fixes.csv
python -m unittest discover -s tests -t .
python tests/probe_edge_cases.py ; python tests/probe_heldout.py
```

Checks A1–A8: unsubscribed/bounced marketing contacts (billing waste), inactive marketing contacts,
duplicates, invalid/role emails, missing key fields, unused custom properties, idle/erroring workflows,
empty/stale lists. Outputs contain record IDs and counts only. See `PROTOTYPE_TEST_RESULTS.md` for
measured accuracy and known limits. Field names follow HubSpot's public docs and are not verified
against a live portal.
