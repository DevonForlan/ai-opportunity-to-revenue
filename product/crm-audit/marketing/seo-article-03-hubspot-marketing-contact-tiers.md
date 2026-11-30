> Status: DRAFT (SEO article 03, 2026-11-30). Not published.
> Needs human review: re-open every linked HubSpot page before publishing (read 2026-11-30 per `research/phase4_launch/01_HUBSPOT_EXPORT_FORMAT.md` §6 and `02_COMPETITIVE_DIFFERENTIATION.md` §A.2); block sizes are PARTIALLY VERIFIED (official but undated table).

<!--
Editor notes (remove before publishing)
- Target query (hypothesis, volume UNKNOWN): "hubspot marketing contact tiers". Brief: seo-keyword-plan.md §3 Brief 03.
- Claim → source → evidence status:
  1. Marketing contacts count toward the billable tier; non-marketing don't → set-contacts-as-marketing / set-contacts-as-non-marketing → VERIFIED (article 01)
  2. Included marketing contacts: Starter 1,000 / Professional 2,000 / Enterprise 10,000 → hubspot.com/pricing/marketing → VERIFIED (01 §6)
  3. Extra contacts sold in blocks: Starter 1,000 / Pro 5,000 / Ent 10,000 → hubspot.com/marketing-contacts (undated) + HubSpot blog (updated 2026-09-14) → PARTIALLY VERIFIED
  4. Going one contact over the tier upgrades automatically; can't be prevented → understand-marketing-contacts-billing → VERIFIED
  5. Notifications at 75%, 90%, 98%; a marketing contact limit can be set → understand-marketing-contacts-billing → VERIFIED (02 §A.2)
  6. Tier is not lowered mid-contract; only at renewal → understand-marketing-contacts-billing + pricing/marketing FAQ → VERIFIED
  7. Non-marketing changes apply at the next update date: monthly billing = monthly renewal day; annual = 1st of each month → understand-marketing-contacts-billing → VERIFIED
  8. Pending contacts show "Marketing contact until next update = Yes" → marketing-contacts KB → VERIFIED
  9. Clean up contacts path; More > Set as non-marketing contacts; workflow action needs Pro/Enterprise → set-contacts-as-non-marketing → VERIFIED
  10. Account shows "Current tier cost" → understand-marketing-contacts-billing → VERIFIED (location; amount varies)
  11. Legacy plans priced per 1,000 → legacy pricing page → VERIFIED (page exists; who it applies to UNKNOWN)
  12. Customers on flexible seats-and-credits pricing don't pay separately for marketing contacts → Product & Services Catalog → VERIFIED
- The worked example uses invented round numbers to show arithmetic only; it is labelled as hypothetical. No dollar amounts are stated.
-->

# HubSpot marketing contact tiers: why removing contacts might not lower your bill (yet)

You've found a few hundred unsubscribed and bounced contacts in HubSpot and set them as non-marketing. Will the bill go down? Possibly — but maybe not by as much as you expect, and not straight away. Here is how the tiers work, with links to HubSpot's own documentation.

## 1. What you're billed on

In Marketing Hub, contacts you set as **marketing contacts** count toward your billable contact tier; **non-marketing** contacts don't
([HubSpot: Set contacts as marketing](https://knowledge.hubspot.com/records/set-contacts-as-marketing);
[HubSpot: Set contacts as non-marketing](https://knowledge.hubspot.com/records/set-contacts-as-non-marketing)).

Each edition includes a number of marketing contacts — Starter 1,000, Professional 2,000, Enterprise 10,000
([HubSpot: Marketing Hub pricing](https://www.hubspot.com/pricing/marketing)).

Beyond that, extra marketing contacts are sold in **blocks**. HubSpot's marketing contacts page lists blocks of 1,000 for Starter, 5,000 for Professional and 10,000 for Enterprise
([HubSpot: Marketing contacts](https://www.hubspot.com/marketing-contacts); also described in
[HubSpot's Marketing Hub pricing guide](https://blog.hubspot.com/marketing/hubspot-marketing-hub-pricing)).
That table is not dated, so treat it as a guide and check your own contract. Older (legacy) plans were priced per 1,000 contacts
([HubSpot: legacy Marketing Hub contact pricing](https://www.hubspot.com/hubspot-product-and-services-catalog/legacy-marketing-hub-contact-pricing)),
and customers on HubSpot's flexible seats-and-credits pricing don't pay separately for marketing contacts at all
([HubSpot Product & Services Catalog](https://legal.hubspot.com/hubspot-product-and-services-catalog)).

Your account shows the **Current tier cost** — what each additional tier costs you per month
([HubSpot: Understand marketing contacts billing](https://knowledge.hubspot.com/account/understand-marketing-contacts-billing)).
That is the number to use in any calculation, not a list price.

## 2. Three rules that surprise people

All three are from [HubSpot: Understand marketing contacts billing](https://knowledge.hubspot.com/account/understand-marketing-contacts-billing):

1. **Going over by one contact upgrades you.** If your marketing contacts exceed your tier — even by one — you're moved to the next tier automatically. HubSpot sends notifications at 75%, 90% and 98% of your tier, and you can set a marketing contact limit.
2. **Tiers don't go down mid-contract.** Once upgraded, you're billed at that tier until renewal. You can only move to a lower tier at renewal (see also the FAQ on [HubSpot's pricing page](https://www.hubspot.com/pricing/marketing)).
3. **Non-marketing changes wait for the update date.** When you set contacts as non-marketing, the change applies on your next update date: on monthly billing, your monthly renewal date; on annual billing, the first of each month. Until then the contact shows **Marketing contact until next update = Yes**
   ([HubSpot: Marketing contacts](https://knowledge.hubspot.com/records/marketing-contacts)).

## 3. Why "contacts removed × price per contact" is the wrong maths

Because you pay per block, the saving is a step, not a slope.

**Hypothetical example** (round numbers chosen to show the arithmetic; check your own contract):

- A Professional account has **9,000** marketing contacts. With 2,000 included and blocks of 5,000, it needs 2,000 + 2 × 5,000 = **12,000** — two extra blocks.
- Remove **1,500** contacts → 7,500. That still needs two extra blocks (7,500 − 2,000 = 5,500, more than one block). **Saving: zero blocks.**
- Remove **2,100** contacts → 6,900. That needs one extra block (6,900 − 2,000 = 4,900). **Saving: one block** — at renewal.

A per-contact calculation would show a small saving in the first case and understate the second.

Two practical consequences:

- **Know your headroom.** How many contacts are you below the next tier boundary? A cleanup that doesn't cross a boundary still has value — it keeps you from being upgraded next month — but it won't shrink the invoice.
- **Time it before renewal.** Savings can only be realised at renewal, and the non-marketing change itself waits for the next update date. Clean up early enough that the change has applied before your renewal date.

## 4. Doing the cleanup in HubSpot

The safest first group is marketing contacts who **can't receive your email at all** — unsubscribed from all email, or hard-bounced.

- HubSpot's **Clean up contacts** tool lists unsubscribed and bounced contacts by default: click your account name > **Account & Billing** > **Marketing Contacts** > **Clean up contacts**, review, **Continue**, then **Schedule changes**.
- Or, in **CRM > Contacts**, select contacts and choose **More** > **Set as non-marketing contacts**.
- On Professional or Enterprise, a workflow can use the **Set marketing contact status** action.

([HubSpot: Set contacts as non-marketing](https://knowledge.hubspot.com/records/set-contacts-as-non-marketing))

Long-inactive contacts are a judgement call — many teams try a re-engagement email first.

## 5. Working out your own numbers

You need four numbers: marketing contacts now, how many you can remove, your edition's included contacts and block size, and your Current tier cost. Then:

`blocks needed = ceil( max(0, contacts − included) ÷ block size )`

Compare blocks needed before and after the cleanup. Subtract any contacts already showing *Marketing contact until next update = Yes* — they're already on their way out.

**Contact Audit** does this from a HubSpot contacts export, inside your browser — the file is not uploaded. Enter what you pay per block and the block size; it shows your tier now, the tier you'd need after removing contacts that can't receive email, your headroom before the next tier, and a per-contact comparison. It also flags inactive contacts, duplicates, invalid addresses and missing fields. The estimate uses only the numbers you enter; your invoice and contract decide the real amount.

[Run the free audit](../site/index.html)

---

*Contact Audit is an independent tool and is not affiliated with, endorsed by or sponsored by HubSpot. HubSpot's rules quoted above were read on 30 November 2026 and may change; the linked pages are authoritative. This article is not financial advice.*
