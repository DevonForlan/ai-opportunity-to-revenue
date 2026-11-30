# How to find HubSpot marketing contacts you're paying for but can never email

*Draft for review (not published). Every factual claim about HubSpot below is linked to HubSpot's own
documentation; re-check the links before publishing.*

HubSpot Marketing Hub bills by **marketing contacts** — contacts you've set as marketing count toward your
billable contact tier ([HubSpot: set contacts as marketing](https://knowledge.hubspot.com/records/set-contacts-as-marketing)).
Non-marketing contacts don't count toward the tier and aren't billed
([HubSpot: set contacts as non-marketing](https://knowledge.hubspot.com/records/set-contacts-as-non-marketing)).

That makes one cleanup especially worthwhile: marketing contacts **who can never receive your email** —
people who unsubscribed from all email or whose address hard-bounced.

## 1. Export the right columns
Export your contacts with: Record ID, Email, Marketing contact status, Unsubscribed from all email,
Email hard bounce reason, Last marketing email open date, Last marketing email click date,
Last activity date, Create date (plus name, company, lifecycle stage and owner if you also want duplicate
and data-quality checks).

## 2. Find the contacts that can't be emailed
Filter for marketing contacts where *Unsubscribed from all email* is true **or** *Email hard bounce reason*
is not empty. These are the safest candidates to set as non-marketing.

## 3. Decide what to do with long-inactive contacts
Contacts with no open, click or activity for a year are a judgment call: some teams run a re-engagement
email first. Don't downgrade them blindly.

## 4. Make the change — and know when it pays off
HubSpot lets you set contacts as non-marketing from the contacts index, with the **Clean up contacts** tool
in Account & Billing, or with a workflow on Professional/Enterprise. Two things to know before you expect
the bill to drop: the change takes effect after your next marketing-contact update date, and your contact
tier isn't downgraded automatically — it changes at renewal
([source](https://knowledge.hubspot.com/records/set-contacts-as-non-marketing)).

## A faster way
If you'd rather not build the filters by hand, the free **Contact Audit for HubSpot** runs these checks on
your export inside your browser — the file never leaves your computer — and shows how many contacts you can
downgrade, plus duplicates and invalid addresses. [Run the free audit](../site/index.html).

---
*Not affiliated with HubSpot.*
