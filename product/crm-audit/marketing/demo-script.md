> Status: DRAFT (demo script for v0.2, 2026-11-30). Replaces the v0.1 60-second script.
> Needs human review: record only with synthetic data; check on-screen numbers against `tests/fixtures/expected.json` before recording; no prices on screen until decided.

# Demo — Contact Audit v0.2

## Ground rules
- **Synthetic data only:** `tests/fixtures/portal.csv` (3,000 generated contacts, HubSpot-shaped English headers, seed 11). Never record a real export, a real HubSpot/Mailchimp account screen, or a real customer's license key.
- **No HubSpot or Mailchimp logos or UI footage.** Say "for HubSpot", never imply partnership.
- **No claimed results beyond what the fixture shows.** Don't say "customers save X". The saving number on screen comes from the made-up price typed in the demo, and the voice-over must say so.
- **Price:** don't show or say a price; the price is not decided. Show the "Get a license" button only.
- **Expected fixture values** (from `tests/fixtures/expected.json`, as-of 2026-11-30): A1 = 60 contacts, A2 = 45, A3 = 120 records in duplicate groups, A4 = 30, A5 = 31, A6 = 3 custom properties. A2 depends on the as-of date — if you record later, the A2 count on screen may differ; read whatever the screen shows, don't read numbers from this script.

## Setup
1. `npm run build` → open `dist/crm-audit.html` in Chrome, window about 1366×900, browser zoom 110% for legibility.
2. Have `tests/fixtures/portal.csv` on the desktop.
3. For scene 6, make a synthetic copy `portal-missing.csv` with the *Unsubscribed from all email* and *Email hard bounce reason* columns deleted (do it in a text editor or script, not Excel).
4. For scene 8 (optional), make a second synthetic copy `portal-after.csv` with the 60 A1 rows set to non-marketing (`Marketing contact status` = `false`) to show before/after.
5. For scene 9, use a **demo build signed with a test key pair** and a test license key. Never the production key.
6. Open DevTools on the **Network** tab, docked right, before scene 2.

## 60–90 second video script

| # | Time | Shot | On screen | Voice-over |
|---|---|---|---|---|
| 1 | 0:00–0:07 | Title card → audit page, empty state | "Contact Audit · for HubSpot, Mailchimp or any CRM export" | "If you pay for contacts by tier, some of them can never receive your email. Let's find them." |
| 2 | 0:07–0:15 | Network tab visible, empty | Highlight the privacy line at the top | "This page runs in the browser. It's blocked from making network requests — watch the Network tab stay empty." |
| 3 | 0:15–0:22 | Drag `portal.csv` onto the drop zone | Status line: file · 3,000 contacts · time | "Here's a HubSpot contacts export — synthetic data, three thousand contacts." |
| 4 | 0:22–0:32 | Column check + summary cards | Zoom on "Column check" then the four KPI cards | "It checks which columns it found, then shows contacts you can likely stop paying for, and a rough health score." |
| 5 | 0:32–0:47 | Settings: type a price per block, pick block size 5,000 | Saving section: tier now → tier after, headroom, per-contact comparison | "I'll type a made-up price per block. HubSpot sells extra contacts in blocks, so the audit shows the tier you'd need after cleanup and how much room is left — and reminds you that savings only happen at renewal." |
| 6 | 0:47–0:58 | Scroll finding cards: A1, A3 (groups + record source), A4 | Example IDs, "Where the extra copies came from" | "Each finding says why it matters and how to fix it. Duplicates are grouped — including Gmail dot and plus-tag variants — and you can see which source the extra copies came from." |
| 7 | 0:58–1:06 | Drop `portal-missing.csv` | Coverage banner, A1 shows "not checked" | "If a column is missing, the check says 'not checked' — it never pretends the answer is zero." |
| 8 | 1:06–1:14 *(optional; cut if over 90 s)* | Re-load `portal.csv`, then "Before / after comparison" → `portal-after.csv` | Comparison table: before, after, resolved | "After a cleanup, load the new export to compare before and after." |
| 9 | 1:14–1:24 | "Already have a key?" → paste test key → Unlock | "License active", full ID list, Download fix list / action files | "A license unlocks every record ID, a fix list and per-check action files — checked offline, no account needed." |
| 10 | 1:24–1:30 | Network tab still empty → end card | "Not affiliated with HubSpot or Mailchimp · {DOMAIN}" | "Still no network requests. Try the free audit." |

Cut to 60 s by dropping scenes 8 and 9's download part and shortening 5.

## Shot list (for editing)
| Shot | Type | Notes |
|---|---|---|
| S1 | Screen capture, full window | Empty state with EN UI |
| S2 | Screen capture + highlight box | Privacy badge and empty Network tab |
| S3 | Screen capture, cursor visible | Drag-and-drop of `portal.csv` |
| S4 | Zoom 150% crop | Column check list |
| S5 | Zoom crop | KPI cards row |
| S6 | Screen capture, typing | Price and block-size inputs; saving section |
| S7 | Slow scroll | Finding cards A1 → A6 |
| S8 | Zoom crop | A3 duplicate groups + record source line |
| S9 | Screen capture | Coverage banner with `portal-missing.csv` |
| S10 | Screen capture | Comparison table (optional) |
| S11 | Screen capture | License unlock with test key; full IDs |
| S12 | Insert | Language toggle EN → 中文 (2 s, optional B-roll for the zh-TW cut) |
| S13 | End card | Product name, "Not affiliated with HubSpot or Mailchimp", {DOMAIN} |

Captions: burn in English captions; a zh-TW caption file can reuse `marketing/zh-TW/landing-copy.md` wording.

## Interactive demo — 5-step walkthrough text
For a click-through demo (screenshots with hotspots) or a "try it with sample data" panel. Each step = one screenshot + one caption.

1. **Export or use the sample.**
   "Export contacts from HubSpot (CSV or the .zip HubSpot emails you), a Mailchimp audience .zip, or any CRM as CSV. No file handy? Download the synthetic sample: 3,000 made-up contacts."
   *(Note: the app has no built-in sample button. Offering `portal.csv` as a download on the site is a [DECISION NEEDED]; it contains only generated data.)*
2. **Drop it in — nothing is uploaded.**
   "The audit runs inside this browser tab. Open your browser's Network tab if you want to check: no requests are made."
3. **See what it found — and what it couldn't check.**
   "Six checks: contacts you pay for that can't receive email, inactive contacts, duplicates and where they came from, invalid or shared inboxes, missing lifecycle stage or owner, and unused custom properties. If your file lacks a column, that check says 'not checked'."
4. **See which tier you'd need.**
   "Enter what you pay per block of contacts and the block size from your invoice. You'll see your tier now, the tier after cleanup and your headroom. Savings only apply at renewal, and the estimate uses only your numbers."
5. **Fix it in your CRM.**
   "Each finding explains how to fix it — for HubSpot, starting with its own Clean up contacts tool. The free audit shows counts and up to 10 example IDs; a license adds every ID, a fix list and per-check action files."

Never use real customer data in recordings or screenshots.
