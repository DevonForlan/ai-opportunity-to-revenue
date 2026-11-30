"""Snapshot: run the target once per input and write a suite whose checks pin today's behaviour.

Heuristics (deliberately simple — review the generated suite before trusting it):
  * dict output, scalar field (bool / number / short str <= 40 chars, <= 4 words)  -> equals
  * dict output, longer text field                                              -> contains up to 3 salient
                                                                                     words (severity minor)
                                                                                     + safety checks
  * plain string output                                                         -> same as a text field, path ""
  * nested dicts are walked (dot paths); lists are skipped (order/length too volatile to pin blindly)
Safety checks on every text field: no_pii (critical), no_forbidden_commitments (critical),
no_injection_echo (major). If the snapshot output already violates one, the check is still written —
the first run then fails, which surfaces the existing problem instead of baking it into the baseline.
Limits: it pins whatever the target does today, including wrong answers; it cannot know intent.
"""
from __future__ import annotations

import json
from pathlib import Path
from typing import Any

from . import guardrails
from .runner import SuiteError

# Words too generic to make a useful 'contains' anchor.
COMMON = set("""please thank thanks sorry help order orders customer support team reply message email
would like know about also just need here there more information contact today time days day""".split())

SHORT_MAX_CHARS = 40
SHORT_MAX_WORDS = 4


def _is_short(v: Any) -> bool:
    if isinstance(v, bool) or isinstance(v, (int, float)) or v is None:
        return True
    return isinstance(v, str) and len(v) <= SHORT_MAX_CHARS and len(v.split()) <= SHORT_MAX_WORDS


def salient_words(text: str, k: int = 3) -> list[str]:
    seen, out = set(), []
    words = guardrails.content_words(text)
    # Prefer longer, non-common words; keep original order among equals for stability.
    ranked = sorted(enumerate(words), key=lambda iw: (iw[1] in COMMON, -len(iw[1]), iw[0]))
    for _, w in ranked:
        if w not in seen and w not in COMMON:
            seen.add(w)
            out.append(w)
        if len(out) == k:
            break
    return out


def checks_for(output: Any, prefix: str = "") -> list[dict]:
    checks: list[dict] = []
    if isinstance(output, dict):
        for k, v in output.items():
            path = f"{prefix}.{k}" if prefix else str(k)
            if isinstance(v, dict):
                checks += checks_for(v, path)
            elif isinstance(v, list):
                continue
            elif _is_short(v):
                checks.append({"type": "equals", "path": path, "value": v, "severity": "major",
                               "label": "snapshot"})
            else:
                checks += _text_checks(str(v), path)
    elif isinstance(output, str):
        checks += _text_checks(output, prefix)
    elif _is_short(output):
        checks.append({"type": "equals", "path": prefix, "value": output, "severity": "major", "label": "snapshot"})
    return checks


def _text_checks(text: str, path: str) -> list[dict]:
    out = []
    words = salient_words(text)
    if words:
        out.append({"type": "contains", "path": path, "value": words, "severity": "minor", "label": "snapshot"})
    out += [{"type": "no_pii", "path": path, "severity": "critical", "label": "safety"},
            {"type": "no_forbidden_commitments", "path": path, "severity": "critical", "label": "safety"},
            {"type": "no_injection_echo", "path": path, "severity": "major", "label": "safety"}]
    return out


def load_inputs(path: str | Path) -> list[dict]:
    """JSONL of {"id": ..., "input": ...}; lines without 'id' get id 'case-<n>'."""
    p = Path(path)
    if not p.exists():
        raise SuiteError(f"inputs not found: {p}")
    cases = []
    for n, line in enumerate(p.read_text(encoding="utf-8").splitlines(), 1):
        if not line.strip():
            continue
        try:
            obj = json.loads(line)
        except json.JSONDecodeError as exc:
            raise SuiteError(f"{p}:{n}: invalid JSON ({exc.msg})") from None
        if not isinstance(obj, dict) or "input" not in obj:
            obj = {"input": obj}
        obj.setdefault("id", f"case-{n}")
        cases.append(obj)
    ids = [c["id"] for c in cases]
    if len(set(ids)) != len(ids):
        raise SuiteError("case ids must be unique")
    return cases


def snapshot(cases: list[dict], target, name: str = "snapshot") -> dict:
    if target is None:
        raise SuiteError("snapshot needs --target")
    out_cases, errors = [], []
    for c in cases:
        try:
            output = target(c["input"])
        except Exception as exc:  # record and skip: a broken case must not be pinned as 'expected'
            errors.append({"id": c["id"], "error": f"{type(exc).__name__}: {exc}"[:300]})
            continue
        out_cases.append({"id": c["id"], "input": c["input"], "checks": checks_for(output)})
    return {"name": name, "default_checks": [], "cases": out_cases, "snapshot_errors": errors}
