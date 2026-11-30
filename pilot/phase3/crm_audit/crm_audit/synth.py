"""Synthetic HubSpot-shaped portal with injected, known issues + ground truth (for precision/recall).
Includes traps that must NOT be flagged (non-marketing unsubscribers, new contacts without activity,
empty dynamic lists, disabled idle workflows, a bad date next to a good recent one).
All data is fake (example.com domains, generated names)."""
from __future__ import annotations

import random
from datetime import datetime, timedelta, timezone

AS_OF = datetime(2026, 11, 30, tzinfo=timezone.utc)
USED_PROPS = [f"custom_used_{i}" for i in range(7)]
UNUSED_PROPS = [f"custom_unused_{i}" for i in range(3)]


def _iso(d: datetime) -> str:
    return d.strftime("%Y-%m-%dT%H:%M:%S.000Z")


def make_portal(n: int = 5000, seed: int = 7):
    rnd = random.Random(seed)
    k = max(5, n // 100)  # size of each injected issue group
    contacts = []
    truth = {f"A{i}": set() for i in range(1, 9)}

    def clean(i: int) -> dict:
        recent = AS_OF - timedelta(days=rnd.randint(1, 60))
        p = {"email": f"user{i}@example{i % 50}.com", "firstname": f"First{i}", "lastname": f"Last{i}",
             "company": f"Company {i % 400}", "phone": f"+1555{i:07d}", "lifecyclestage": "lead",
             "hubspot_owner_id": str(100 + i % 9), "hs_marketable_status": "true" if rnd.random() < 0.8 else "false",
             "createdate": _iso(AS_OF - timedelta(days=rnd.randint(400, 900))),
             "hs_email_last_open_date": _iso(recent), "notes_last_updated": ""}
        for prop in USED_PROPS:
            if rnd.random() < 0.5:
                p[prop] = "x"
        return p

    for i in range(n):
        contacts.append({"id": str(10000 + i), "properties": clean(i), "archived": False})
    idx = list(range(n))
    rnd.shuffle(idx)
    groups = [idx[j * k:(j + 1) * k] for j in range(12)]

    def mk(i):
        contacts[i]["properties"]["hs_marketable_status"] = "true"
        return contacts[i]["properties"]

    for i in groups[0]:                      # A1 unsubscribed marketing contacts
        mk(i)["hs_email_optout"] = "true"; truth["A1"].add(contacts[i]["id"])
    for i in groups[1]:                      # A1 hard-bounced marketing contacts
        mk(i)["hs_email_hard_bounce_reason_enum"] = "MAILBOX_FULL"; truth["A1"].add(contacts[i]["id"])
    for i in groups[2]:                      # trap: unsubscribed but already NON-marketing -> not A1
        contacts[i]["properties"].update(hs_marketable_status="false", hs_email_optout="true")
    for i in groups[3]:                      # A2 inactive: all engagement > 1 year old
        p = mk(i); old = _iso(AS_OF - timedelta(days=rnd.randint(400, 800)))
        p.update(hs_email_last_open_date=old, hs_email_last_click_date=old); truth["A2"].add(contacts[i]["id"])
    for i in groups[4][: k // 2]:            # A2 inactive: never engaged, created long ago
        p = mk(i); p["hs_email_last_open_date"] = ""; truth["A2"].add(contacts[i]["id"])
    for i in groups[4][k // 2:]:             # trap: never engaged but created last month -> not A2
        p = mk(i); p.update(hs_email_last_open_date="", createdate=_iso(AS_OF - timedelta(days=20)))
    for i in groups[5]:                      # A4 invalid / role addresses on marketing contacts
        p = mk(i)
        p["email"] = rnd.choice([f"broken{i}@", f"no-at-sign{i}.com", f"info@example-role{i}.com",
                                 f"sales@example-role{i}.com"])
        truth["A4"].add(contacts[i]["id"])
    for i in groups[6][: k // 2]:            # A5 missing lifecycle
        contacts[i]["properties"]["lifecyclestage"] = ""; truth["A5"].add(contacts[i]["id"])
    for i in groups[6][k // 2:]:             # A5 missing owner
        contacts[i]["properties"].pop("hubspot_owner_id"); truth["A5"].add(contacts[i]["id"])
    for i in groups[7]:                      # trap: one unparsable date next to a recent valid one -> not A2
        mk(i)["hs_email_last_click_date"] = "not-a-date"
    next_id = 10000 + n
    for i in groups[8]:                      # A3 duplicates by email (case/whitespace variants)
        src = contacts[i]["properties"]
        dup = dict(src, email="  " + src["email"].upper() + " ", firstname=f"Dup{next_id}")
        contacts.append({"id": str(next_id), "properties": dup})
        truth["A3"] |= {contacts[i]["id"], str(next_id)}; next_id += 1
    for i in groups[9]:                      # A3 duplicates by name + company, different email
        src = contacts[i]["properties"]
        dup = dict(src, email=f"other{next_id}@example.org")
        contacts.append({"id": str(next_id), "properties": dup})
        truth["A3"] |= {contacts[i]["id"], str(next_id)}; next_id += 1
    # Bad records the loader must survive (not counted in truth).
    contacts += [{"properties": {"email": "noid@example.com"}}, {"id": "", "properties": {}},
                 {"id": str(next_id), "properties": "corrupted"},   # kept with empty props -> truly missing A5 fields
                 {"id": str(next_id + 1), "properties": {"email": "gone@example.com"}, "archived": True}]
    truth["A5"].add(str(next_id))

    props = ([{"name": p, "hubspotDefined": False, "objectType": "contacts"} for p in USED_PROPS + UNUSED_PROPS]
             + [{"name": n_, "hubspotDefined": True} for n_ in ("email", "firstname", "lifecyclestage")])
    for i in rnd.sample(range(n), 2):        # unused props: filled on far fewer than 1% of contacts
        contacts[i]["properties"][UNUSED_PROPS[0]] = "x"
    truth["A6"] = set(UNUSED_PROPS)

    workflows = []
    for w in range(20):
        wf = {"id": 500 + w, "name": f"Workflow {w}", "isEnabled": True, "enrolled_last_90d": 100,
              "errors_last_90d": 1}
        if w < 4:
            wf["enrolled_last_90d"] = 0; truth["A7"].add(str(500 + w))
        elif w < 7:
            wf["errors_last_90d"] = 10; truth["A7"].add(str(500 + w))
        elif w < 9:
            wf.pop("enrolled_last_90d"); wf.pop("errors_last_90d")   # stats unknown -> reported, not flagged
        workflows.append(wf)
    workflows += [{"id": 600 + w, "name": f"Old {w}", "isEnabled": False, "enrolled_last_90d": 0} for w in range(5)]

    lists = []
    for x in range(15):
        lst = {"listId": 700 + x, "processingType": "DYNAMIC", "size": 50,
               "updatedAt": _iso(AS_OF - timedelta(days=10))}
        if x < 3:
            lst.update(processingType="MANUAL", size=0); truth["A8"].add(str(700 + x))
        elif x < 5:
            lst["updatedAt"] = _iso(AS_OF - timedelta(days=400)); truth["A8"].add(str(700 + x))
        elif x == 5:
            lst["size"] = 0                   # trap: empty DYNAMIC list, recently updated -> not flagged
        lists.append(lst)
    portal = {"contacts": contacts, "properties": props, "workflows": workflows, "lists": lists}
    return portal, {k_: sorted(v) for k_, v in truth.items()}


# HubSpot display labels (VERIFIED against knowledge.hubspot.com default contact properties, 2026-11-30).
# Value formats in real exports (e.g. "Marketing contact") are NOT verified -> exported in mixed forms.
CSV_COLUMNS = [("Record ID", None), ("First Name", "firstname"), ("Last Name", "lastname"), ("Email", "email"),
               ("Phone Number", "phone"), ("Company Name", "company"), ("Lifecycle Stage", "lifecyclestage"),
               ("Contact owner", "hubspot_owner_id"), ("Marketing contact status", "hs_marketable_status"),
               ("Unsubscribed from all email", "hs_email_optout"),
               ("Email hard bounce reason", "hs_email_hard_bounce_reason_enum"),
               ("Last marketing email open date", "hs_email_last_open_date"),
               ("Last marketing email click date", "hs_email_last_click_date"),
               ("Last activity date", "notes_last_updated"), ("Create date", "createdate")]


def _export_value(field: str | None, v: str, i: int) -> str:
    if field == "hs_marketable_status":
        return ("Marketing contact" if v == "true" else "Non-marketing contact") if i % 2 else v
    if v and field and field.endswith(("date", "_updated")) and v[:4].isdigit() and "T" in v and i % 3 == 0:
        return v[:16].replace("T", " ")  # "2026-10-01 12:00" style for a third of rows
    return v


def to_hubspot_csv(portal: dict) -> str:
    """Export the contacts the Python loader would keep, as a HubSpot-style CSV (labels as headers)."""
    import csv
    import io
    custom = [p["name"] for p in portal["properties"] if p.get("hubspotDefined") is False]
    buf = io.StringIO()
    w = csv.writer(buf, lineterminator="\r\n")
    w.writerow([c for c, _ in CSV_COLUMNS] + custom)
    for i, rec in enumerate(portal["contacts"]):
        if not isinstance(rec, dict) or rec.get("id") in (None, "") or rec.get("archived") is True:
            continue
        props = rec["properties"] if isinstance(rec.get("properties"), dict) else {}
        row = [str(rec["id"])] + [_export_value(f, str(props.get(f) or ""), i) for _, f in CSV_COLUMNS[1:]]
        w.writerow(row + [str(props.get(c) or "") for c in custom])
    return "﻿" + buf.getvalue()  # HubSpot-like UTF-8 BOM
