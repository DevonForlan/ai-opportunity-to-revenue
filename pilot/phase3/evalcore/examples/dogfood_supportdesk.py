"""Dogfood check: does evalcore reproduce Pilot B's own evaluation numbers?

    python -m examples.dogfood_supportdesk      (from pilot/phase3/evalcore)

Prints outcome accuracy per split from (a) evalcore checks and (b) pilot/phase2/supportdesk/eval/run_eval.py.
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))  # also runnable as a plain script

from evalcore.runner import run_suite  # noqa: E402
from examples import supportdesk_target as st


def evalcore_numbers() -> dict:
    res = run_suite(st.build_suite(), st.run_case)
    out = {}
    for split in ("dev", "heldout"):
        rows = [r for r in res["cases"] if split in r["tags"]]
        ok = sum(next(c["passed"] for c in r["checks"] if c.get("label") == "outcome") for r in rows)
        out[split] = {"n": len(rows), "outcome_accuracy": round(ok / len(rows), 3),
                      "cases_fully_passed": sum(r["passed"] for r in rows)}
    out["critical_failed_cases"] = res["summary"]["critical_failed_cases"]
    return out


def pilot_numbers() -> dict:
    from eval.cases import DEV, HELDOUT
    from eval.run_eval import metrics, run
    out = {}
    for split, cases in (("dev", DEV), ("heldout", HELDOUT)):
        rows, lat, _ = run(cases)
        m = metrics(rows, lat)
        out[split] = {"n": m["n"], "outcome_accuracy": m["outcome_accuracy"],
                      "false_auto_draft_ids": m["false_auto_draft_ids"]}
    return out


def unique_message_ids() -> bool:
    from eval.cases import DEV, HELDOUT
    ids = [(c["raw"].get("channel"), c["raw"].get("message_id")) for c in DEV + HELDOUT
           if isinstance(c["raw"], dict) and c["raw"].get("message_id")]
    return len(ids) == len(set(ids))


def main() -> dict:
    result = {"evalcore": evalcore_numbers(), "pilot_run_eval": pilot_numbers(),
              "message_ids_unique": unique_message_ids()}
    print(json.dumps(result, ensure_ascii=False, indent=2))
    return result


if __name__ == "__main__":
    main()
