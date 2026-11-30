> Status: DRAFT (SEO article 02, 2026-11-30). Not published.
> Needs human review: re-open every linked Mailchimp help page before publishing (all read 2026-11-30 per `research/phase4_launch/04_MULTI_CRM_EXPANSION.md` §1.1, §6); Mailchimp may change its pricing rules.

<!--
Editor notes (remove before publishing)
- Target query (hypothesis, volume UNKNOWN): "mailchimp charging for unsubscribed contacts". Brief: seo-keyword-plan.md §3 Brief 02.
- Claim → source → evidence status:
  1. Subscribed, unsubscribed and non-subscribed contacts count toward the contact total → about-mailchimp-pricing-plans → VERIFIED (04 §1.1)
  2. Archived, cleaned and deleted contacts don't count toward the total or price → about-mailchimp-pricing-plans → VERIFIED
  3. Going over the plan's contact limit leads to extra charges for additional contacts → mailchimp-pricing-tiers / about-mailchimp-pricing-plans → VERIFIED (04 §1.1, wording kept general on purpose)
  4. Archived contacts don't count toward the billing tier; can be unarchived → archive-unarchive-contacts → VERIFIED
  5. Mailchimp suggests re-engagement / removing inactive contacts → remove-inactive-contacts → PARTIALLY VERIFIED (search summary only) — re-read before publishing
  6. Export: Audience > Export audience > Export CSV; may be a zip with one CSV per status; Owner/Admin only; export kept 30 days → view-export-contacts → VERIFIED
- Deliberately NOT claimed: what "cleaned" means in detail, any dollar amounts, any column names beyond those listed as VERIFIED in 04, any accuracy or savings.
-->

# Is Mailchimp charging you for unsubscribed contacts? How to check — and what to do

If your Mailchimp bill keeps creeping up while your list of people who actually want your email doesn't, the reason may be in how Mailchimp counts contacts.

## Unsubscribed contacts still count

Mailchimp's own pricing help says: *"Subscribed, unsubscribed, and non-subscribed contacts are included in your contact count."*
([Mailchimp: About Mailchimp pricing plans](https://mailchimp.com/help/about-mailchimp-pricing-plans/))

So someone who unsubscribed years ago, and whom you can no longer email, can still count toward the contact total your plan is priced on.

The same page also says what does **not** count: *"Archived, cleaned, and deleted contacts don't count toward your contact total or the price."*
([Mailchimp: About Mailchimp pricing plans](https://mailchimp.com/help/about-mailchimp-pricing-plans/))

If your audience grows past your plan's contact limit, you pay more for the additional contacts
([Mailchimp: About Mailchimp pricing plans](https://mailchimp.com/help/about-mailchimp-pricing-plans/);
[Mailchimp: pricing tiers](https://mailchimp.com/help/mailchimp-pricing-tiers/)). Check those pages for the current limits and prices for your plan — they are not repeated here because they change.

## Step 1 — See how many unsubscribed contacts you have

The simplest way to see the split is to export your audience. In Mailchimp, go to **Audience > Export audience > Export CSV**. Only account Owners and Admins can export, and the export is kept for 30 days
([Mailchimp: View or export contacts](https://mailchimp.com/help/view-export-contacts/)).

The export can arrive as a **.zip file with one CSV per status** — subscribed, unsubscribed, non-subscribed and cleaned
([Mailchimp: View or export contacts](https://mailchimp.com/help/view-export-contacts/)).
That makes the first count easy: the number of rows in the *unsubscribed* file is the number of contacts you can't email but still pay for. Rows in the *non-subscribed* file also count toward your total; whether you still need them is your call.

## Step 2 — Decide: archive, or keep?

Mailchimp's answer to "stop paying for this contact but keep the record" is **archiving**. Archived contacts don't count toward your billing tier, and you can unarchive them later
([Mailchimp: Archive or unarchive contacts](https://mailchimp.com/help/archive-unarchive-contacts/)).

A reasonable order of work:

1. **Unsubscribed contacts** — they can't receive your marketing email. Archiving them is usually the clearest saving. Check first whether anyone on your team relies on them for reporting or for another tool.
2. **Non-subscribed contacts** — these count too. Ask why they are in the audience (for example, imported from a store or a form) before archiving.
3. **Subscribed but inactive contacts** — Mailchimp's guidance on inactive contacts suggests trying to re-engage them before removing them
   ([Mailchimp: Remove inactive contacts](https://mailchimp.com/help/remove-inactive-contacts/)). Don't archive these blindly.
4. **Cleaned contacts** — already not counted, so there is nothing to save there.

## Step 3 — Remember when the bill changes

Archiving lowers the contact count your plan is based on. How and when that shows up on your invoice depends on your plan and billing cycle — check your plan details in Mailchimp and the [pricing plans help page](https://mailchimp.com/help/about-mailchimp-pricing-plans/) before you promise anyone a number.

## Doing it faster with an export audit

Counting rows across four CSV files is easy for a small list and tedious for a large one — especially if you also want to spot duplicates or broken addresses before you decide.

**Contact Audit** reads the Mailchimp export .zip inside your browser — the file is not uploaded anywhere — and shows:

- unsubscribed contacts that still count toward your plan,
- duplicates (including Gmail dot and +tag variants) and invalid or role addresses (a format check, not a delivery test),
- if you enter what you pay per block of contacts and the block size, the tier you would need after cleanup.

The free audit shows counts and up to 10 examples per check. A paid license adds the full email list for each check, generated on your computer, which you can use to find those contacts in Mailchimp. Mailchimp's exact export file names have not been confirmed against every account yet, so the audit shows the status it assigned to each file for you to check.

[Run the free audit](../site/index.html)

---

*Contact Audit is an independent tool and is not affiliated with, endorsed by or sponsored by Mailchimp or Intuit. Mailchimp's rules quoted above were read on 30 November 2026 and may change; the linked pages are authoritative.*
