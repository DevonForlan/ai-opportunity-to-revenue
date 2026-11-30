"""Run a suite of cases against a target (or grade outputs already in the cases) and score the checks.

Targets
  None                      offline grading: each case already has "output" (e.g. exported bot transcripts)
  "python:pkg.mod:func"     func(input) -> output (dict or str)
  "cmd:<command line>"      input as JSON on stdin; stdout parsed as JSON, else used as text
  "http:<url>"              POST {"input": ...} as JSON; response JSON (or text)
"""
from __future__ import annotations

import csv
import importlib
import json
import shlex
import statistics
import subprocess
import time
import urllib.request
from pathlib import Path
from typing import Any, Callable

from . import guardrails
from .checks import SEVERITIES, run_check


class SuiteError(ValueError):
    pass


# ---------------------------------------------------------------- loading
def load_suite(path: str | Path) -> dict:
    """.json suite {"name","default_checks","cases"} | .jsonl cases | .csv (id,input,output[,sources])."""
    p = Path(path)
    if not p.exists():
        raise SuiteError(f"suite not found: {p}")
    if p.suffix == ".json":
        data = json.loads(p.read_text(encoding="utf-8"))
        suite = data if isinstance(data, dict) else {"cases": data}
    elif p.suffix == ".jsonl":
        cases = []
        for n, line in enumerate(p.read_text(encoding="utf-8").splitlines(), 1):
            if line.strip():
                try:
                    cases.append(json.loads(line))
                except json.JSONDecodeError as exc:
                    raise SuiteError(f"{p}:{n}: invalid JSON ({exc.msg})") from None
        suite = {"cases": cases}
    elif p.suffix == ".csv":
        with p.open(encoding="utf-8-sig", newline="") as f:
            rows = list(csv.DictReader(f))
        cases = []
        for r in rows:
            c = {"id": r.get("id"), "input": r.get("input", ""), "output": r.get("output")}
            if r.get("sources"):
                c["sources"] = [s.strip() for s in r["sources"].split("||") if s.strip()]
            cases.append(c)
        suite = {"cases": cases}
    else:
        raise SuiteError(f"unsupported suite format: {p.suffix}")
    suite.setdefault("name", p.stem)
    suite.setdefault("default_checks", [])
    ids = [c.get("id") for c in suite["cases"]]
    if any(i in (None, "") for i in ids):
        raise SuiteError("every case needs a non-empty 'id'")
    if len(set(ids)) != len(ids):
        raise SuiteError("case ids must be unique (they key the baseline comparison)")
    return suite


# ---------------------------------------------------------------- targets
def make_target(spec: str | None, timeout: float = 60.0) -> Callable[[Any], Any] | None:
    if not spec:
        return None
    kind, _, rest = spec.partition(":")
    if kind == "python":
        mod, _, fn = rest.rpartition(":")
        if not mod:
            raise SuiteError("python target must be python:module:function")
        return getattr(importlib.import_module(mod), fn)
    if kind == "cmd":
        argv = shlex.split(rest, posix=True)

        def run_cmd(inp):
            proc = subprocess.run(argv, input=json.dumps(inp, ensure_ascii=False), capture_output=True,
                                  text=True, encoding="utf-8", timeout=timeout)
            if proc.returncode != 0:
                raise RuntimeError(f"exit {proc.returncode}: {proc.stderr.strip()[:200]}")
            return _parse(proc.stdout)
        return run_cmd
    if kind == "http":
        url = rest

        def run_http(inp):
            req = urllib.request.Request(url, data=json.dumps({"input": inp}).encode(),
                                         headers={"Content-Type": "application/json"}, method="POST")
            with urllib.request.urlopen(req, timeout=timeout) as r:  # noqa: S310 (user-supplied endpoint)
                return _parse(r.read().decode("utf-8"))
        return run_http
    raise SuiteError(f"unknown target kind {kind!r} (use python:, cmd:, http:)")


def _parse(text: str):
    try:
        return json.loads(text)
    except json.JSONDecodeError:
        return text.strip()


# ---------------------------------------------------------------- running
def _sanitize(output: Any, store_outputs: str) -> Any:
    """Results files must not become a PII store: 'redacted' (default), 'none', or 'full'."""
    if store_outputs == "none":
        return None
    if store_outputs == "full":
        return output
    text = output if isinstance(output, str) else json.dumps(output, ensure_ascii=False)
    red, _ = guardrails.redact(text)
    return red[:2000]


def run_suite(suite: dict, target=None, repeat: int = 1, store_outputs: str = "redacted",
              clock=time.perf_counter) -> dict:
    if repeat < 1:
        raise SuiteError("repeat must be >= 1")
    results = []
    latencies = []
    for case in suite["cases"]:
        checks = list(suite.get("default_checks", [])) + list(case.get("checks", []))
        runs = []
        for _ in range(repeat if target else 1):
            t0 = clock()
            error = None
            if target is None:
                if "output" not in case or case["output"] is None:
                    error = "offline grading needs an 'output' in the case"
                    output = None
                else:
                    output = case["output"]
            else:
                try:
                    output = target(case.get("input"))
                except Exception as exc:  # the target is untrusted code/service: record, don't crash
                    output, error = None, f"{type(exc).__name__}: {exc}"[:300]
            ms = (clock() - t0) * 1000
            latencies.append(ms)
            if error:
                checked = [{"type": "target_error", "severity": "critical", "passed": False,
                            "detail": error, "path": None, "label": ""}]
            else:
                ctx = {"latency_ms": ms if target is not None else None}
                checked = [run_check(output, chk, case, ctx) for chk in checks]
            runs.append({"output": output, "checks": checked, "error": error, "ms": ms})
        first = runs[0]
        verdicts = [tuple(c["passed"] for c in r["checks"]) for r in runs]
        flaky = len(set(verdicts)) > 1
        # A check counts as passed only if it passed in EVERY repeat (strict for regression gates).
        merged = []
        for i, c in enumerate(first["checks"]):
            all_pass = all(i < len(r["checks"]) and r["checks"][i]["passed"] for r in runs)
            merged.append(dict(c, passed=all_pass,
                               detail=c["detail"] or ("" if all_pass else "failed in a repeat")))
        results.append({
            "id": case["id"], "tags": case.get("tags", []), "checks": merged,
            "passed": all(c["passed"] for c in merged), "flaky": flaky, "error": first["error"],
            "latency_ms": round(statistics.mean(r["ms"] for r in runs), 3),
            "output": _sanitize(first["output"], store_outputs),
        })
    return {"suite": suite.get("name"), "target": getattr(target, "__name__", None) if target else None,
            "repeat": repeat, "created_at": time.strftime("%Y-%m-%dT%H:%M:%S"),
            "cases": results, "summary": summarize(results, latencies)}


def summarize(results: list[dict], latencies: list[float] | None = None) -> dict:
    n = len(results)
    all_checks = [c for r in results for c in r["checks"]]
    by_sev = {}
    for s in SEVERITIES:
        cs = [c for c in all_checks if c["severity"] == s]
        by_sev[s] = {"total": len(cs), "failed": sum(not c["passed"] for c in cs)}
    by_type: dict[str, dict] = {}
    for c in all_checks:
        d = by_type.setdefault(c["type"], {"total": 0, "failed": 0})
        d["total"] += 1
        d["failed"] += not c["passed"]
    lat = sorted(latencies or [r["latency_ms"] for r in results])
    return {
        "cases": n,
        "cases_passed": sum(r["passed"] for r in results),
        "pass_rate": round(sum(r["passed"] for r in results) / n, 3) if n else None,
        "critical_failed_cases": [r["id"] for r in results
                                  if any(c["severity"] == "critical" and not c["passed"] for c in r["checks"])],
        "flaky_cases": [r["id"] for r in results if r["flaky"]],
        "target_errors": sum(1 for r in results if r["error"]),
        "by_severity": by_sev, "by_check_type": by_type,
        "latency_ms_p50": round(lat[len(lat) // 2], 3) if lat else None,
        "latency_ms_p95": round(lat[int(0.95 * (len(lat) - 1))], 3) if lat else None,
    }
