"""Build parity fixtures from the Python reference implementation.
Writes tests/fixtures/{portal.csv, expected.json}: the CSV the JS engine reads, and the Python
audit result (IDs per check A1-A6) it must reproduce exactly.
Run: python tools/make_fixture.py [N] [SEED]"""
import json
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(HERE.parent.parent / "pilot" / "phase3" / "crm_audit"))

from crm_audit.audit import run_audit  # noqa: E402
from crm_audit.model import from_dict  # noqa: E402
from crm_audit.synth import AS_OF, make_portal, to_hubspot_csv  # noqa: E402


def main(n=3000, seed=11):
    portal, _ = make_portal(n, seed)
    res = run_audit(from_dict(portal), as_of=AS_OF, price_per_1000=10.0)
    expected = {f["id"]: f["affected_ids"] for f in res["findings"] if f["id"] in {"A1", "A2", "A3", "A4", "A5", "A6"}}
    out = HERE / "tests" / "fixtures"
    out.mkdir(parents=True, exist_ok=True)
    (out / "portal.csv").write_text(to_hubspot_csv(portal), encoding="utf-8", newline="")
    (out / "expected.json").write_text(json.dumps({"as_of": "2026-11-30", "n": n, "seed": seed,
                                                   "removable": res["removable_marketing_contacts"],
                                                   "ids": expected}, indent=1), encoding="utf-8")
    print(f"fixtures written: {n} contacts; " + ", ".join(f"{k}={len(v)}" for k, v in expected.items()))


if __name__ == "__main__":
    main(*(int(a) for a in sys.argv[1:3]))
