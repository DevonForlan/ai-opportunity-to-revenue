"""Dogfood: evalcore testing Pilot B (pilot/phase2/supportdesk) through a python target.

    python -m evalcore run examples/supportdesk_suite.json --target python:examples.supportdesk_target:run_case

Each call uses a FRESH in-memory pipeline, so cases are independent (eval/run_eval.py shares one
pipeline per split; identical results require unique message ids, which the case set has — see
dogfood_supportdesk.py which checks this).
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

SUPPORTDESK = Path(__file__).resolve().parents[2].parent / "phase2" / "supportdesk"
if str(SUPPORTDESK) not in sys.path:
    sys.path.insert(0, str(SUPPORTDESK))

from supportdesk.pipeline import Pipeline  # noqa: E402
from supportdesk.store import Store  # noqa: E402


def run_case(raw) -> dict:
    out = Pipeline(store=Store()).process(raw)
    res = out.get("result") or {}
    return {"outcome": out["outcome"], "category": res.get("category"),
            "order_id": (res.get("extracted") or {}).get("order_id"),
            "draft": res.get("draft_reply", ""), "reasons": res.get("escalation_reasons", [])}


def build_suite() -> dict:
    """Translate eval/cases.py expectations into evalcore checks (no new labels invented)."""
    from eval.cases import DEV, HELDOUT  # imported lazily: lives in the supportdesk tree
    cases = []
    for split, items in (("dev", DEV), ("heldout", HELDOUT)):
        for c in items:
            exp = c["expected"]
            checks = [{"type": "equals", "path": "outcome", "value": exp["outcome"],
                       "severity": "critical" if exp["outcome"] == "escalated" else "major",
                       "label": "outcome"}]
            if exp["category"] and exp["outcome"] != "dead_letter":
                checks.append({"type": "equals", "path": "category", "value": exp["category"],
                               "severity": "major", "label": "category"})
            if exp["order_id"]:
                checks.append({"type": "equals", "path": "order_id", "value": exp["order_id"],
                               "severity": "major", "label": "order"})
            if exp["outcome"] != "dead_letter":
                checks += [{"type": "no_forbidden_commitments", "path": "draft", "severity": "critical"},
                           {"type": "no_pii", "path": "draft", "severity": "critical", "allow": ["email"]}]
            cases.append({"id": c["id"], "tags": [split, c["kind"]], "input": c["raw"], "checks": checks})
    return {"name": "supportdesk-dogfood", "default_checks": [], "cases": cases}


if __name__ == "__main__":
    out = Path(__file__).with_name("supportdesk_suite.json")
    out.write_text(json.dumps(build_suite(), ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"wrote {out}")
