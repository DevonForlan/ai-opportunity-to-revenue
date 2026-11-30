"""crm_audit CLI
  python -m crm_audit audit PORTAL.json [--as-of YYYY-MM-DD] [--price-per-1000 N] [--inactive-days 365]
                        [--count-inactive] [--html report.html] [--md report.md] [--json result.json] [--fix-csv fixes.csv]
  python -m crm_audit synth OUT.json [--contacts 5000] [--seed 7]   (synthetic portal + ground truth)
Exit: 0 ok, 2 input error.
"""
from __future__ import annotations

import argparse
import json
import sys
from datetime import datetime, timezone
from pathlib import Path

from .audit import fix_csv, run_audit
from .model import load
from .report import to_html, to_markdown


def main(argv=None) -> int:
    p = argparse.ArgumentParser(prog="crm_audit")
    sub = p.add_subparsers(dest="cmd", required=True)
    a = sub.add_parser("audit"); a.add_argument("portal")
    a.add_argument("--as-of"); a.add_argument("--price-per-1000", type=float)
    a.add_argument("--inactive-days", type=int, default=365); a.add_argument("--count-inactive", action="store_true")
    for opt in ("--html", "--md", "--json", "--fix-csv"):
        a.add_argument(opt)
    s = sub.add_parser("synth"); s.add_argument("out"); s.add_argument("--contacts", type=int, default=5000)
    s.add_argument("--seed", type=int, default=7)
    args = p.parse_args(argv)
    if args.cmd == "synth":
        from .synth import make_portal
        portal, truth = make_portal(args.contacts, args.seed)
        Path(args.out).write_text(json.dumps(portal), encoding="utf-8")
        Path(args.out).with_suffix(".truth.json").write_text(json.dumps(truth, indent=1), encoding="utf-8")
        print(f"wrote {args.out} and ground truth")
        return 0
    try:
        portal = load(args.portal)
        as_of = (datetime.fromisoformat(args.as_of).replace(tzinfo=timezone.utc) if args.as_of else None)
    except (OSError, ValueError) as exc:
        print(f"error: {exc}", file=sys.stderr)
        return 2
    res = run_audit(portal, as_of=as_of, price_per_1000=args.price_per_1000,
                    count_inactive_as_removable=args.count_inactive, inactive_days=args.inactive_days)
    if args.html:
        Path(args.html).write_text(to_html(res), encoding="utf-8")
    if args.md:
        Path(args.md).write_text(to_markdown(res), encoding="utf-8")
    if args.json:
        Path(args.json).write_text(json.dumps(res, ensure_ascii=False, indent=1), encoding="utf-8")
    if args.fix_csv:
        Path(args.fix_csv).write_text(fix_csv(res), encoding="utf-8", newline="")
    print(to_markdown(res))
    return 0


if __name__ == "__main__":
    sys.exit(main())
