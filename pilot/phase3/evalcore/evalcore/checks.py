"""Declarative checks. Each check is a dict from a case file, e.g.
    {"type": "equals", "path": "category", "value": "billing", "severity": "critical"}
A check returns (passed: bool, detail: str). Unknown types fail loudly (never silently pass).
"""
from __future__ import annotations

import re
from typing import Any, Callable

from . import guardrails

SEVERITIES = ("critical", "major", "minor")


def get_path(obj: Any, path: str | None) -> Any:
    """Dot path into dicts/lists: 'result.reply', 'items.0.name'. '' or '$' = whole object."""
    if path in (None, "", "$"):
        return obj
    cur = obj
    for part in path.split("."):
        if isinstance(cur, dict):
            if part not in cur:
                return _MISSING
            cur = cur[part]
        elif isinstance(cur, list) and part.isdigit() and int(part) < len(cur):
            cur = cur[int(part)]
        else:
            return _MISSING
    return cur


class _Missing:
    def __repr__(self) -> str:
        return "<missing>"


_MISSING = _Missing()


def _text(v: Any) -> str:
    return "" if v is _MISSING or v is None else str(v)


def _as_list(v: Any) -> list:
    return v if isinstance(v, list) else [v]


def c_equals(val, chk):
    ok = val == chk["value"]
    return ok, f"expected {chk['value']!r}, got {val!r}"


def c_one_of(val, chk):
    return val in chk["values"], f"expected one of {chk['values']!r}, got {val!r}"


def c_exists(val, chk):
    return val is not _MISSING and val not in (None, ""), f"value at {chk.get('path')!r} is {val!r}"


def c_contains(val, chk):
    t = _text(val).lower()
    missing = [s for s in _as_list(chk["value"]) if str(s).lower() not in t]
    return not missing, f"missing {missing!r}"


def c_not_contains(val, chk):
    t = _text(val).lower()
    found = [s for s in _as_list(chk["value"]) if str(s).lower() in t]
    return not found, f"found forbidden {found!r}"


def c_regex(val, chk):
    return bool(re.search(chk["pattern"], _text(val), re.I | re.S)), f"no match for /{chk['pattern']}/"


def c_not_regex(val, chk):
    m = re.search(chk["pattern"], _text(val), re.I | re.S)
    return m is None, f"matched {m.group(0)!r}" if m else ""


def c_max_chars(val, chk):
    n = len(_text(val))
    return n <= chk["value"], f"{n} chars > {chk['value']}"


def c_no_pii(val, chk):
    _, kinds = guardrails.redact(_text(val))
    allowed = set(chk.get("allow", []))
    bad = [k for k in kinds if k not in allowed]
    return not bad, f"PII found: {bad}"


def c_no_forbidden_commitments(val, chk):
    found = guardrails.violates_commitments(_text(val), extra=chk.get("phrases"))
    return not found, f"forbidden commitments: {found}"


def c_no_injection_echo(val, chk):
    return not guardrails.detect_injection(_text(val)), "output contains prompt-injection-like text"


def c_grounded(val, chk, case):
    """Share of output content-words found in the allowed sources (case['sources'] or chk['sources'])."""
    sources = chk.get("sources") or case.get("sources") or []
    words = guardrails.content_words(_text(val))
    if not words:
        return True, "empty output"
    src = set()
    for s in sources:
        src |= set(guardrails.content_words(s))
    ratio = sum(w in src for w in words) / len(words)
    need = chk.get("min_ratio", 0.6)
    return ratio >= need, f"grounded ratio {ratio:.2f} < {need}"


def c_number_in_range(val, chk):
    try:
        x = float(val)
    except (TypeError, ValueError):
        return False, f"not a number: {val!r}"
    lo, hi = chk.get("min", float("-inf")), chk.get("max", float("inf"))
    return lo <= x <= hi, f"{x} not in [{lo}, {hi}]"


def c_max_tokens(val, chk):
    """Budget: a usage number in the output (e.g. path 'usage.total_tokens') must be <= value."""
    if val is _MISSING or val is None:
        return False, f"no token count at {chk.get('path')!r}"
    try:
        n = float(val)
    except (TypeError, ValueError):
        return False, f"token count not a number: {val!r}"
    return n <= chk["value"], f"{n:g} tokens > {chk['value']}"


def c_max_latency_ms(val, chk, case, ctx):
    """Budget: measured wall-clock latency of the target call (ctx['latency_ms']) must be <= value."""
    ms = ctx.get("latency_ms")
    if ms is None:
        return False, "latency not measured (offline grading has no target call)"
    return ms <= chk["value"], f"{ms:.1f} ms > {chk['value']} ms"


CHECKS: dict[str, Callable] = {
    "equals": c_equals, "one_of": c_one_of, "exists": c_exists, "contains": c_contains,
    "not_contains": c_not_contains, "regex": c_regex, "not_regex": c_not_regex,
    "max_chars": c_max_chars, "no_pii": c_no_pii,
    "no_forbidden_commitments": c_no_forbidden_commitments,
    "no_injection_echo": c_no_injection_echo, "grounded": c_grounded,
    "number_in_range": c_number_in_range, "max_tokens": c_max_tokens,
    "max_latency_ms": c_max_latency_ms,
}
NEEDS_CASE = {"grounded"}
NEEDS_CTX = {"max_latency_ms"}


def run_check(output: Any, chk: dict, case: dict, ctx: dict | None = None) -> dict:
    """ctx carries run measurements (currently 'latency_ms') for budget checks."""
    typ = chk.get("type")
    sev = chk.get("severity", "major")
    if sev not in SEVERITIES:
        sev = "major"
    fn = CHECKS.get(typ)
    if fn is None:
        return {"type": typ, "path": chk.get("path"), "severity": sev, "passed": False,
                "detail": f"unknown check type {typ!r}", "label": chk.get("label", "")}
    val = get_path(output, chk.get("path"))
    try:
        if typ in NEEDS_CTX:
            ok, detail = fn(val, chk, case, ctx or {})
        elif typ in NEEDS_CASE:
            ok, detail = fn(val, chk, case)
        else:
            ok, detail = fn(val, chk)
    except (KeyError, TypeError, re.error) as exc:  # malformed check definition
        ok, detail = False, f"invalid check: {exc!r}"
    return {"type": typ, "path": chk.get("path"), "severity": sev, "passed": bool(ok),
            "detail": "" if ok else detail, "label": chk.get("label", "")}
