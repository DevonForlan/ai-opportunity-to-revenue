"""Audit checks A1-A8 (see research/phase3_product/06_PROTOTYPE_SPECS.md).
Every finding carries only record IDs and counts -- never emails, names or phone numbers.
"""
from __future__ import annotations

import re
import unicodedata
from datetime import datetime, timedelta

from .model import Portal, parse_date

# Local part: dot-atoms without leading/trailing/double dots, or a quoted string.
# Domain: labels of letters/digits/hyphens incl. non-ASCII (IDN), TLD >= 2 letters.
EMAIL_RE = re.compile(
    r'^(?:[A-Za-z0-9!#$%&\'*+/=?^_`{|}~-]+(?:\.[A-Za-z0-9!#$%&\'*+/=?^_`{|}~-]+)*|"[^"\r\n]+")'
    r"@(?:[^\W_](?:[\w-]*[^\W_])?\.)+[^\W\d_]{2,}$")
COMPANY_SUFFIXES = re.compile(
    r"(incorporated|inc|llc|ltd|limited|corporation|corp|company|co|gmbh|plc|股份有限公司|有限公司|公司)$")
ROLE_LOCALPARTS = {"info", "sales", "support", "admin", "contact", "hello", "office", "service", "marketing",
                   "noreply", "no-reply", "billing", "team", "hr", "jobs", "webmaster", "postmaster"}
ENGAGEMENT_FIELDS = ("hs_email_last_open_date", "hs_email_last_click_date", "notes_last_updated")


def finding(fid, title, severity, ids, action, denominator, **extra):
    ids = sorted(set(ids), key=lambda x: (len(x), x))
    return {"id": fid, "title": title, "severity": severity, "count": len(ids),
            "share": round(len(ids) / denominator, 4) if denominator else 0.0,
            "affected_ids": ids, "action": action, **extra}


def marketable(portal: Portal):
    return [c for c in portal.contacts if c.flag("hs_marketable_status")]


def a1_unsubscribed_or_bounced(portal: Portal, cfg) -> dict:
    mk = marketable(portal)
    ids = [c.id for c in mk if c.flag("hs_email_optout") or c.get("hs_email_hard_bounce_reason_enum")]
    return finding("A1", "Marketing contacts that can never receive email (unsubscribed or hard-bounced)",
                   "high", ids, "Set as non-marketing contacts (no email can reach them).", len(mk),
                   removable=True)


def a2_inactive(portal: Portal, cfg) -> dict:
    as_of: datetime = cfg["as_of"]
    cutoff = as_of - timedelta(days=cfg.get("inactive_days", 365))
    a1 = set(a1_unsubscribed_or_bounced(portal, cfg)["affected_ids"])
    ids = []
    unparsable = 0
    for c in marketable(portal):
        if c.id in a1:
            continue
        dates = []
        for f in ENGAGEMENT_FIELDS:
            raw = c.get(f)
            d = parse_date(raw)
            if raw and d is None:
                unparsable += 1
            if d:
                dates.append(d)
        last = max(dates) if dates else None
        created = parse_date(c.get("createdate"))
        if (last and last < cutoff) or (last is None and created and created < cutoff):
            ids.append(c.id)
    if unparsable:
        portal.note("unparsable_engagement_dates", unparsable)
    return finding("A2", f"Marketing contacts with no engagement for {cfg.get('inactive_days', 365)}+ days",
                   "medium", ids, "Review, then set as non-marketing or run a re-engagement campaign first.",
                   len(marketable(portal)), removable=cfg.get("count_inactive_as_removable", False))


def _nfkc(s: str) -> str:
    return unicodedata.normalize("NFKC", s)  # full-width -> half-width (common in TW/JP data)


def _norm_email(e: str) -> str:
    e = _nfkc(e).strip().lower()
    local, _, domain = e.partition("@")
    if domain in ("gmail.com", "googlemail.com"):  # Gmail ignores dots and +tags in the local part
        local = local.split("+", 1)[0].replace(".", "")
        domain = "gmail.com"
    return f"{local}@{domain}" if domain else local


def _norm_text(s: str) -> str:
    return re.sub(r"[^0-9a-z一-鿿]+", "", _nfkc(s).lower())


def _norm_company(s: str) -> str:
    c = _norm_text(s)
    while True:  # strip trailing legal suffixes repeatedly ("acme co ltd")
        stripped = COMPANY_SUFFIXES.sub("", c)
        if stripped == c or not stripped:
            return c
        c = stripped


def a3_duplicates(portal: Portal, cfg) -> dict:
    parent = {c.id: c.id for c in portal.contacts}

    def find(x):
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x

    def union(a, b):
        ra, rb = find(a), find(b)
        if ra != rb:
            parent[rb] = ra

    by_key: dict[tuple, str] = {}
    for c in portal.contacts:
        keys = []
        e = _norm_email(c.get("email"))
        if e:
            keys.append(("e", e))
        fn, ln, co = _norm_text(c.get("firstname")), _norm_text(c.get("lastname")), _norm_company(c.get("company"))
        if fn and ln and co:
            keys.append(("n", *sorted((fn, ln)), co))  # order-insensitive: catches swapped first/last
        for k in keys:
            if k in by_key:
                union(by_key[k], c.id)
            else:
                by_key[k] = c.id
    groups: dict[str, list[str]] = {}
    for c in portal.contacts:
        groups.setdefault(find(c.id), []).append(c.id)
    dup_groups = [sorted(g, key=lambda x: (len(x), x)) for g in groups.values() if len(g) > 1]
    ids = [i for g in dup_groups for i in g]
    extra_records = sum(len(g) - 1 for g in dup_groups)
    return finding("A3", "Duplicate contacts (same email, or same name + company)", "high", ids,
                   "Merge each group (keep the oldest record).", len(portal.contacts),
                   groups=sorted(dup_groups), extra_records=extra_records)


def a4_bad_or_role_email(portal: Portal, cfg) -> dict:
    invalid, role = [], []
    for c in marketable(portal):
        e = _nfkc(c.get("email"))
        if not e or not EMAIL_RE.match(e):
            invalid.append(c.id)
        elif e.split("@", 1)[0].lower() in ROLE_LOCALPARTS:
            role.append(c.id)
    return finding("A4", "Marketing contacts with invalid or role-based email addresses", "medium",
                   invalid + role, "Fix invalid addresses; consider non-marketing for role inboxes.",
                   len(marketable(portal)), invalid_ids=sorted(invalid), role_ids=sorted(role))


def a5_missing_key_fields(portal: Portal, cfg) -> dict:
    fields = cfg.get("required_fields", ["lifecyclestage", "hubspot_owner_id"])
    missing = {f: [c.id for c in portal.contacts if not c.get(f)] for f in fields}
    n = len(portal.contacts) or 1
    fill = {f: round(1 - len(v) / n, 4) for f, v in missing.items()}
    ids = [i for v in missing.values() for i in v]
    sev = "medium" if any(r < 0.8 for r in fill.values()) else "low"
    return finding("A5", "Contacts missing key fields (" + ", ".join(fields) + ")", sev, ids,
                   "Backfill with a workflow or import; make the fields required on forms.",
                   len(portal.contacts), fill_rate=fill)


def a6_unused_custom_properties(portal: Portal, cfg) -> dict:
    n = len(portal.contacts) or 1
    threshold = cfg.get("property_min_fill", 0.01)
    unused = []
    for prop in portal.properties:
        if prop.get("hubspotDefined") is True or prop.get("objectType", "contacts") != "contacts":
            continue
        name = prop["name"]
        filled = sum(1 for c in portal.contacts if c.get(name))
        if filled / n < threshold:
            unused.append(name)
    return finding("A6", f"Custom contact properties filled on <{threshold:.0%} of contacts", "low", unused,
                   "Archive or hide unused properties to keep forms and reports clean.",
                   len([p for p in portal.properties if p.get("hubspotDefined") is not True]))


def a7_workflows(portal: Portal, cfg) -> dict:
    idle, erroring, unknown = [], [], []
    for w in portal.workflows:
        if not w.get("isEnabled"):
            continue
        wid = str(w.get("id"))
        enrolled, errors = w.get("enrolled_last_90d"), w.get("errors_last_90d")
        if enrolled is None:
            unknown.append(wid)
            continue
        if enrolled == 0:
            idle.append(wid)
        elif errors is not None and errors / enrolled > cfg.get("workflow_error_rate", 0.05):
            erroring.append(wid)
    enabled = sum(1 for w in portal.workflows if w.get("isEnabled"))
    return finding("A7", "Active workflows that are idle (0 enrolments in 90 days) or error-prone (>5% errors)",
                   "medium", idle + erroring, "Turn off idle workflows; fix actions that error.", enabled,
                   idle_ids=sorted(idle), erroring_ids=sorted(erroring), stats_unknown_ids=sorted(unknown))


def a8_lists(portal: Portal, cfg) -> dict:
    cutoff = cfg["as_of"] - timedelta(days=cfg.get("stale_list_days", 180))
    ids = []
    for x in portal.lists:
        lid = str(x.get("listId", x.get("id")))
        size = x.get("size")
        updated = parse_date(x.get("updatedAt"))
        if (x.get("processingType", "").upper() == "MANUAL" and size == 0) or (updated and updated < cutoff):
            ids.append(lid)
    return finding("A8", "Empty static lists or lists not updated in 180+ days", "low", ids,
                   "Delete or archive to reduce clutter.", len(portal.lists))


ALL_CHECKS = [a1_unsubscribed_or_bounced, a2_inactive, a3_duplicates, a4_bad_or_role_email,
              a5_missing_key_fields, a6_unused_custom_properties, a7_workflows, a8_lists]
