"""Load a HubSpot-shaped portal export and normalise it defensively.

Input JSON: {"contacts": [{"id", "properties": {...}}], "properties": [{"name", "hubspotDefined"}],
             "workflows": [...], "lists": [...]}
Field names follow HubSpot's public CRM v3 docs; they have NOT been verified against a live portal.
Bad records are skipped or degraded and counted in `issues` -- never a crash.
"""
from __future__ import annotations

import json
from dataclasses import dataclass, field
from datetime import datetime, timezone
from pathlib import Path


@dataclass
class Contact:
    id: str
    p: dict

    def get(self, name: str) -> str:
        v = self.p.get(name)
        return "" if v is None else str(v).strip()

    def flag(self, name: str) -> bool:
        return self.get(name).lower() in ("true", "1", "yes")


@dataclass
class Portal:
    contacts: list[Contact]
    properties: list[dict]
    workflows: list[dict]
    lists: list[dict]
    issues: dict[str, int] = field(default_factory=dict)

    def note(self, kind: str, n: int = 1) -> None:
        self.issues[kind] = self.issues.get(kind, 0) + n


def parse_date(v) -> datetime | None:
    """ISO-8601 (with Z or offset), YYYY-MM-DD, or epoch milliseconds (HubSpot uses both)."""
    if v in (None, ""):
        return None
    s = str(v).strip()
    try:
        if s.isdigit() and len(s) >= 12:
            return datetime.fromtimestamp(int(s) / 1000, tz=timezone.utc)
        d = datetime.fromisoformat(s.replace("Z", "+00:00"))
        return d if d.tzinfo else d.replace(tzinfo=timezone.utc)
    except (ValueError, OverflowError, OSError):
        return None


def load(path: str | Path) -> Portal:
    raw_bytes = Path(path).read_bytes()
    try:
        text = raw_bytes.decode("utf-8-sig")
        bad_encoding = 0
    except UnicodeDecodeError:
        text = raw_bytes.decode("utf-8", errors="replace")
        bad_encoding = 1
    data = json.loads(text)
    return from_dict(data, bad_encoding)


def from_dict(data: dict, bad_encoding: int = 0) -> Portal:
    if not isinstance(data, dict):
        raise ValueError("portal export must be a JSON object")
    portal = Portal([], [], [], [])
    if bad_encoding:
        portal.note("non_utf8_bytes_replaced")
    seen = set()
    for rec in data.get("contacts") or []:
        if not isinstance(rec, dict) or rec.get("id") in (None, ""):
            portal.note("contact_without_id_skipped")
            continue
        cid = str(rec["id"])
        if cid in seen:
            portal.note("duplicate_contact_id_skipped")
            continue
        seen.add(cid)
        props = rec.get("properties")
        if not isinstance(props, dict):
            portal.note("contact_properties_not_object")
            props = {}
        if rec.get("archived") is True:
            portal.note("archived_contact_skipped")
            continue
        portal.contacts.append(Contact(cid, props))
    portal.properties = [p for p in data.get("properties") or [] if isinstance(p, dict) and p.get("name")]
    portal.workflows = [w for w in data.get("workflows") or [] if isinstance(w, dict)]
    portal.lists = [x for x in data.get("lists") or [] if isinstance(x, dict)]
    return portal
