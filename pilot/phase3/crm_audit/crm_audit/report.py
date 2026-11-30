"""Self-contained HTML / Markdown report. Contains IDs and counts only."""
from __future__ import annotations

import html

SEV_LABEL = {"high": "High", "medium": "Medium", "low": "Low"}


def to_markdown(r: dict) -> str:
    t = r["totals"]
    lines = [f"# CRM health audit — as of {r['as_of']}", "",
             f"**Health score: {r['health_score']}/100** (heuristic)", "",
             f"- Contacts: {t['contacts']} · marketing contacts: {t['marketing_contacts']} · workflows: "
             f"{t['workflows']} · lists: {t['lists']} · custom properties: {t['custom_properties']}",
             f"- Marketing contacts you can safely downgrade: **{r['removable_marketing_contacts']}**"]
    if r["savings"]:
        s = r["savings"]
        lines.append(f"- Estimated monthly saving: **{s['estimated_monthly_saving']}** "
                     f"(at {s['price_per_1000_input']} per 1,000 contacts you entered)")
    lines += ["", "| Priority | Check | Affected | Share | What to do |", "|---|---|---|---|---|"]
    for f in r["findings"]:
        lines.append(f"| {SEV_LABEL[f['severity']]} | {f['id']} {f['title']} | {f['count']} | "
                     f"{f['share']:.1%} | {f['action']} |")
    if r["data_issues"]:
        lines += ["", "Data issues found while reading the export: " +
                  ", ".join(f"{k} ({v})" for k, v in sorted(r["data_issues"].items()))]
    return "\n".join(lines) + "\n"


def to_html(r: dict) -> str:
    e = html.escape
    t = r["totals"]
    rows = "".join(
        f"<tr class='{f['severity']}'><td>{SEV_LABEL[f['severity']]}</td><td><b>{e(f['id'])}</b> {e(f['title'])}</td>"
        f"<td>{f['count']}</td><td>{f['share']:.1%}</td><td>{e(f['action'])}</td></tr>" for f in r["findings"])
    saving = ""
    if r["savings"]:
        s = r["savings"]
        saving = (f"<div class='kpi'><span>{s['estimated_monthly_saving']}</span>estimated monthly saving "
                  f"(at your price {s['price_per_1000_input']} / 1,000)</div>")
    issues = ""
    if r["data_issues"]:
        issues = "<p class='note'>Data issues: " + e(", ".join(f"{k} ({v})" for k, v in
                                                               sorted(r["data_issues"].items()))) + "</p>"
    return f"""<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport"
content="width=device-width,initial-scale=1"><title>CRM health audit</title><style>
:root{{--bg:#fff;--fg:#1c1c1c;--muted:#666;--line:#ddd;--high:#b3261e;--med:#a15c00;--low:#3b6e3b}}
@media (prefers-color-scheme:dark){{:root{{--bg:#151515;--fg:#eee;--muted:#aaa;--line:#333}}}}
body{{background:var(--bg);color:var(--fg);font-family:system-ui,sans-serif;max-width:980px;margin:2rem auto;padding:0 16px}}
.kpis{{display:flex;gap:16px;flex-wrap:wrap}}.kpi{{border:1px solid var(--line);border-radius:8px;padding:12px 16px;
color:var(--muted)}}.kpi span{{display:block;font-size:28px;font-weight:600;color:var(--fg)}}
table{{border-collapse:collapse;width:100%;margin-top:16px}}td,th{{border-bottom:1px solid var(--line);padding:8px;
text-align:left;vertical-align:top}}tr.high td:first-child{{color:var(--high);font-weight:600}}
tr.medium td:first-child{{color:var(--med);font-weight:600}}tr.low td:first-child{{color:var(--low)}}
.note{{color:var(--muted);font-size:14px}}</style></head><body>
<h1>CRM health audit</h1><p class="note">As of {e(r['as_of'])} · generated {e(r['generated_at'])} ·
this report contains record IDs and counts only (no emails or names).</p>
<div class="kpis"><div class="kpi"><span>{r['health_score']}/100</span>health score (heuristic)</div>
<div class="kpi"><span>{r['removable_marketing_contacts']}</span>marketing contacts to downgrade</div>{saving}
<div class="kpi"><span>{t['contacts']}</span>contacts audited</div></div>
<table><tr><th>Priority</th><th>Check</th><th>Affected</th><th>Share</th><th>What to do</th></tr>{rows}</table>
{issues}</body></html>"""
