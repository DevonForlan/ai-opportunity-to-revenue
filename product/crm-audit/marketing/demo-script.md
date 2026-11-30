# 60-second demo script (synthetic data only)

Setup: `npm run build`, open `dist/crm-audit.html`, have `tests/fixtures/portal.csv` (synthetic, 3,000 contacts) ready.

| Time | Screen | Voice-over |
|---|---|---|
| 0–8s | Audit page | "HubSpot bills you for marketing contacts. Let's see how many of yours can never receive an email." |
| 8–15s | Drop `portal.csv` | "This is a contacts export. It stays on this computer — the page can't make network requests." |
| 15–25s | KPI cards | "Health score, how many marketing contacts we can downgrade, and the monthly saving at the price I entered." |
| 25–40s | Findings table | "Unsubscribed and bounced contacts, long-inactive ones, duplicates — including Gmail dot variants — and invalid emails." |
| 40–50s | “Not evaluated” note (use an export without bounce column) | "If a column is missing, the check says so instead of pretending everything is fine." |
| 50–60s | Unlock + download fix list | "With a license you get every record ID as a CSV to act on in HubSpot." |

Never use real customer data in recordings.
