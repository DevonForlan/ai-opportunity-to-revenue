"""evalcore CLI
  python -m evalcore run SUITE [--target SPEC] [--repeat N] [--store-outputs redacted|none|full]
                              [--out results.json] [--junit out.xml] [--report out.md|out.html]
  python -m evalcore compare BASELINE.json CURRENT.json [--fail-on critical|any|none]
                              [--report out.md|out.html] [--junit out.xml]
  python -m evalcore report RESULTS.json [--out report.md|report.html]
  python -m evalcore snapshot INPUTS.jsonl --target SPEC --out suite.json
Exit codes: run -> 0 if no critical failures else 1; compare -> 0 if gate PASS else 1;
snapshot -> 0 (1 if any input errored); 2 = usage/suite error.
"""
from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

from .compare import compare
from .junit import to_junit
from .report import to_html, to_markdown
from .runner import SuiteError, load_suite, make_target, run_suite
from .snapshot import load_inputs, snapshot


def _write_report(path: str, results: dict, comparison: dict | None) -> None:
    text = to_html(results, comparison) if path.endswith(".html") else to_markdown(results, comparison)
    Path(path).write_text(text, encoding="utf-8")


def main(argv=None) -> int:
    p = argparse.ArgumentParser(prog="evalcore")
    sub = p.add_subparsers(dest="cmd", required=True)
    r = sub.add_parser("run"); r.add_argument("suite"); r.add_argument("--target")
    r.add_argument("--repeat", type=int, default=1); r.add_argument("--out")
    r.add_argument("--store-outputs", choices=["redacted", "none", "full"], default="redacted")
    r.add_argument("--timeout", type=float, default=60.0)
    r.add_argument("--junit"); r.add_argument("--report")
    c = sub.add_parser("compare"); c.add_argument("baseline"); c.add_argument("current")
    c.add_argument("--fail-on", choices=["critical", "any", "none"], default="critical")
    c.add_argument("--report"); c.add_argument("--junit")
    rp = sub.add_parser("report"); rp.add_argument("results"); rp.add_argument("--out")
    s = sub.add_parser("snapshot"); s.add_argument("inputs"); s.add_argument("--target", required=True)
    s.add_argument("--out", required=True); s.add_argument("--name"); s.add_argument("--timeout", type=float, default=60.0)
    a = p.parse_args(argv)
    try:
        if a.cmd == "run":
            res = run_suite(load_suite(a.suite), make_target(a.target, a.timeout), a.repeat, a.store_outputs)
            if a.out:
                Path(a.out).write_text(json.dumps(res, ensure_ascii=False, indent=2), encoding="utf-8")
            if a.junit:
                Path(a.junit).write_text(to_junit(res), encoding="utf-8")
            if a.report:
                _write_report(a.report, res, None)
            print(json.dumps(res["summary"], ensure_ascii=False, indent=2))
            return 1 if res["summary"]["critical_failed_cases"] else 0
        if a.cmd == "compare":
            base = json.loads(Path(a.baseline).read_text(encoding="utf-8"))
            cur = json.loads(Path(a.current).read_text(encoding="utf-8"))
            cmp = compare(base, cur, a.fail_on)
            if a.report:
                _write_report(a.report, cur, cmp)
            if a.junit:
                Path(a.junit).write_text(to_junit(cur, cmp), encoding="utf-8")
            print(json.dumps({k: v for k, v in cmp.items() if k not in ("fixes",)}, ensure_ascii=False, indent=2))
            return 0 if cmp["gate"] == "PASS" else 1
        if a.cmd == "report":
            res = json.loads(Path(a.results).read_text(encoding="utf-8"))
            if a.out:
                _write_report(a.out, res, None)
            else:
                sys.stdout.write(to_markdown(res))
            return 0
        if a.cmd == "snapshot":
            suite = snapshot(load_inputs(a.inputs), make_target(a.target, a.timeout),
                             a.name or Path(a.inputs).stem)
            Path(a.out).write_text(json.dumps(suite, ensure_ascii=False, indent=2), encoding="utf-8")
            n_checks = sum(len(c["checks"]) for c in suite["cases"])
            print(json.dumps({"cases": len(suite["cases"]), "checks": n_checks,
                              "errors": suite["snapshot_errors"]}, ensure_ascii=False, indent=2))
            return 1 if suite["snapshot_errors"] else 0
    except (SuiteError, FileNotFoundError, json.JSONDecodeError) as exc:
        print(f"error: {exc}", file=sys.stderr)
        return 2
    return 2


if __name__ == "__main__":
    sys.exit(main())
