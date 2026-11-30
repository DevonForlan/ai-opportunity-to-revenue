"""Render results (and optional comparison) as Markdown or a self-contained HTML page."""
from __future__ import annotations

import html

_ORDER = {"critical": 0, "major": 1, "minor": 2}


def _sections(results: dict, comparison: dict | None, max_failures: int):
    """Shared content model: (title, bullet lines, table header, table rows) per section."""
    s = results["summary"]
    out = [("Summary", [
        f"Created: {results.get('created_at')} · repeat: {results.get('repeat')}",
        f"Cases passed: {s['cases_passed']}/{s['cases']} (pass rate {s['pass_rate']})",
        f"Critical-failure cases: {len(s['critical_failed_cases'])} · flaky: {len(s['flaky_cases'])}"
        f" · target errors: {s['target_errors']}",
        f"Latency p50/p95 (ms): {s['latency_ms_p50']} / {s['latency_ms_p95']}"], None, [])]
    if comparison:
        c = comparison
        out.append((f"Gate: {c['gate']} (fail on {c['fail_on']})", [
            f"Pass rate: {c['pass_rate']['baseline']} → {c['pass_rate']['current']}",
            f"Regressions: {len(c['regressions'])} (critical {c['critical_regressions']}) · fixes: {len(c['fixes'])}",
            f"New cases: {len(c['new_cases'])} (failing {len(c['new_case_failures'])}) · removed: "
            f"{len(c['removed_cases'])} · newly flaky: {', '.join(c['newly_flaky']) or 'none'}"],
            ["case", "check", "severity", "detail"],
            [[r["case"], r["check"], r["severity"], r["detail"]] for r in c["regressions"][:max_failures]]))
    out.append(("Failures by check type", [], ["check", "failed/total"],
                [[t, f"{d['failed']}/{d['total']}"] for t, d in sorted(s["by_check_type"].items())]))
    fails = sorted(((r["id"], c) for r in results["cases"] for c in r["checks"] if not c["passed"]),
                   key=lambda x: _ORDER.get(x[1]["severity"], 3))
    rows = [[cid, c["severity"], f"{c['type']} {c.get('path') or ''} {c.get('label') or ''}".strip(), c["detail"]]
            for cid, c in fails[:max_failures]]
    notes = [f"{len(fails) - max_failures} more not shown"] if len(fails) > max_failures else []
    out.append((f"Failed checks ({len(fails)})", notes, ["case", "severity", "check", "detail"], rows))
    return out


def to_markdown(results: dict, comparison: dict | None = None, max_failures: int = 50) -> str:
    lines = [f"# Eval report — {results.get('suite')}", ""]
    for title, bullets, header, rows in _sections(results, comparison, max_failures):
        lines += [f"## {title}", ""] + [f"- {b}" for b in bullets]
        if header:
            lines += ["", "| " + " | ".join(header) + " |", "|" + "---|" * len(header)]
            lines += ["| " + " | ".join(_md(x) for x in r) + " |" for r in rows]
        lines.append("")
    return "\n".join(lines)


def _md(s) -> str:
    return str(s).replace("|", "\\|").replace("\n", " ")[:200]


def to_html(results: dict, comparison: dict | None = None, max_failures: int = 200) -> str:
    e = html.escape
    parts = [f"<h1>Eval report — {e(str(results.get('suite')))}</h1>"]
    for title, bullets, header, rows in _sections(results, comparison, max_failures):
        parts.append(f"<h2>{e(title)}</h2>")
        parts += [f"<p>{e(b)}</p>" for b in bullets]
        if header:
            parts.append("<table><tr>" + "".join(f"<th>{e(h)}</th>" for h in header) + "</tr>")
            parts += ["<tr>" + "".join(f"<td>{e(str(x))}</td>" for x in r) + "</tr>" for r in rows]
            parts.append("</table>")
    return ("<!doctype html><html><head><meta charset='utf-8'><title>Eval report</title><style>"
            "body{font-family:system-ui,sans-serif;max-width:960px;margin:2rem auto;padding:0 1rem}"
            "table{border-collapse:collapse;width:100%}td,th{border:1px solid #ccc;padding:4px 6px;font-size:14px;"
            "text-align:left}</style></head><body>" + "\n".join(parts) + "</body></html>")
