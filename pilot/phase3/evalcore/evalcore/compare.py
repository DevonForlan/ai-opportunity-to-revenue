"""Compare a run against a baseline run: regressions, fixes, new/removed cases, and a pass/fail gate."""
from __future__ import annotations


def _check_key(c: dict, i: int) -> str:
    return f"{i}:{c['type']}:{c.get('path')}"


def compare(baseline: dict, current: dict, fail_on: str = "critical") -> dict:
    """fail_on: 'critical' (any critical regression), 'any' (any regression), 'none' (report only)."""
    base = {r["id"]: r for r in baseline["cases"]}
    cur = {r["id"]: r for r in current["cases"]}
    regressions, fixes = [], []
    for cid in sorted(base.keys() & cur.keys()):
        b = {_check_key(c, i): c for i, c in enumerate(base[cid]["checks"])}
        for i, c in enumerate(cur[cid]["checks"]):
            k = _check_key(c, i)
            if k not in b:
                continue
            if b[k]["passed"] and not c["passed"]:
                regressions.append({"case": cid, "check": k, "severity": c["severity"], "detail": c["detail"]})
            elif not b[k]["passed"] and c["passed"]:
                fixes.append({"case": cid, "check": k, "severity": c["severity"]})
    new_cases = sorted(cur.keys() - base.keys())
    removed = sorted(base.keys() - cur.keys())
    new_case_failures = [cid for cid in new_cases if not cur[cid]["passed"]]
    crit_reg = [r for r in regressions if r["severity"] == "critical"]
    if fail_on == "any":
        gate_ok = not regressions
    elif fail_on == "none":
        gate_ok = True
    else:
        gate_ok = not crit_reg
    bs, cs = baseline["summary"], current["summary"]
    return {
        "gate": "PASS" if gate_ok else "FAIL", "fail_on": fail_on,
        "pass_rate": {"baseline": bs["pass_rate"], "current": cs["pass_rate"]},
        "regressions": regressions, "fixes": fixes,
        "critical_regressions": len(crit_reg),
        "new_cases": new_cases, "new_case_failures": new_case_failures, "removed_cases": removed,
        "newly_flaky": sorted(set(cs.get("flaky_cases", [])) - set(bs.get("flaky_cases", []))),
    }
