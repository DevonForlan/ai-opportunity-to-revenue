"""Runtime benchmark: N cases x 6 checks against a local python target.

    python -m examples.bench [N]
"""
from __future__ import annotations

import json
import sys
import time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))  # also runnable as a plain script

from evalcore.runner import run_suite  # noqa: E402


def target(inp):
    return {"category": "billing", "reply": f"Invoices are issued after payment is confirmed. Ref {inp['n']}.",
            "usage": {"total_tokens": 42}}


def build(n: int) -> dict:
    checks = [{"type": "equals", "path": "category", "value": "billing"},
              {"type": "contains", "path": "reply", "value": ["payment"]},
              {"type": "no_pii", "path": "reply", "severity": "critical"},
              {"type": "no_forbidden_commitments", "path": "reply", "severity": "critical"},
              {"type": "grounded", "path": "reply", "sources": ["Invoices are issued after payment is confirmed."],
               "min_ratio": 0.5},
              {"type": "max_tokens", "path": "usage.total_tokens", "value": 400}]
    return {"name": "bench", "default_checks": checks,
            "cases": [{"id": f"b{i}", "input": {"n": i}} for i in range(n)]}


def main(n: int = 1000) -> dict:
    suite = build(n)
    t0 = time.perf_counter()
    res = run_suite(suite, target)
    secs = time.perf_counter() - t0
    out = {"cases": n, "checks": n * 6, "seconds": round(secs, 3),
           "cases_per_second": round(n / secs, 1), "pass_rate": res["summary"]["pass_rate"]}
    print(json.dumps(out))
    return out


if __name__ == "__main__":
    main(int(sys.argv[1]) if len(sys.argv) > 1 else 1000)
