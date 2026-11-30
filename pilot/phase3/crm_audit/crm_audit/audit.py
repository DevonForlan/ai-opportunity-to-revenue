"""Run all checks, compute a heuristic health score and (optional) savings estimate."""
from __future__ import annotations

import csv
import io
import time
from datetime import datetime, timezone

from .checks import ALL_CHECKS
from .model import Portal

SEVERITY_WEIGHT = {"high": 30, "medium": 15, "low": 5}
PRIORITY = {"high": 0, "medium": 1, "low": 2}


def run_audit(portal: Portal, as_of: datetime | None = None, price_per_1000: float | None = None,
              count_inactive_as_removable: bool = False, **cfg) -> dict:
    t0 = time.perf_counter()
    cfg = dict(cfg, as_of=as_of or datetime.now(timezone.utc),
               count_inactive_as_removable=count_inactive_as_removable)
    findings = []
    for check in ALL_CHECKS:
        try:
            findings.append(check(portal, cfg))
        except Exception as exc:  # one broken check must not hide the others
            portal.note(f"check_failed:{check.__name__}:{type(exc).__name__}")
    findings.sort(key=lambda f: (PRIORITY[f["severity"]], -f["count"]))
    # Heuristic score: each finding costs up to its severity weight, scaled by the share affected
    # (x4 so that 25% affected = full penalty). Documented as a heuristic, not a benchmark.
    penalty = sum(SEVERITY_WEIGHT[f["severity"]] * min(1.0, 4 * f["share"]) for f in findings if f["count"])
    score = max(0, round(100 - penalty))
    removable = sorted({i for f in findings if f.get("removable") for i in f["affected_ids"]})
    marketing = sum(1 for c in portal.contacts if c.flag("hs_marketable_status"))
    savings = None
    if price_per_1000 is not None:
        savings = {"removable_marketing_contacts": len(removable), "price_per_1000_input": price_per_1000,
                   "estimated_monthly_saving": round(len(removable) / 1000 * price_per_1000, 2),
                   "note": "Estimate = removable / 1000 x the price YOU entered. Actual billing depends on "
                           "your HubSpot contract and tier boundaries."}
    return {
        "generated_at": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "as_of": cfg["as_of"].strftime("%Y-%m-%d"),
        "totals": {"contacts": len(portal.contacts), "marketing_contacts": marketing,
                   "workflows": len(portal.workflows), "lists": len(portal.lists),
                   "custom_properties": sum(1 for p in portal.properties if p.get("hubspotDefined") is not True)},
        "health_score": score, "findings": findings, "removable_marketing_contacts": len(removable),
        "savings": savings, "data_issues": dict(portal.issues),
        "runtime_ms": round((time.perf_counter() - t0) * 1000, 1),
    }


def fix_csv(result: dict) -> str:
    """One row per (record id, issue). IDs only -- importable back into HubSpot for bulk edits."""
    buf = io.StringIO()
    w = csv.writer(buf)
    w.writerow(["record_id", "object", "issue", "severity", "recommended_action"])
    obj = {"A6": "property", "A7": "workflow", "A8": "list"}
    for f in result["findings"]:
        for rid in f["affected_ids"]:
            w.writerow([rid, obj.get(f["id"], "contact"), f["id"], f["severity"], f["action"]])
    return buf.getvalue()
