"""HELDOUT edge cases, written AFTER the fixes driven by probe_edge_cases.py and run once without tuning.
Results are recorded as-is in PROTOTYPE_TEST_RESULTS.md. Do not tune the code on these."""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from crm_audit.audit import run_audit  # noqa: E402
from crm_audit.model import from_dict  # noqa: E402
from crm_audit.synth import AS_OF  # noqa: E402

DUPS = [
    ("googlemail vs gmail", {"email": "a.b@googlemail.com"}, {"email": "ab@gmail.com"}, True),
    ("trailing space in name", {"firstname": "Amy ", "lastname": "Lin", "company": "Acme"},
     {"firstname": "Amy", "lastname": "Lin", "company": "Acme"}, True),
    ("Ltd. vs Limited", {"firstname": "Amy", "lastname": "Lin", "company": "Foo Ltd."},
     {"firstname": "Amy", "lastname": "Lin", "company": "Foo Limited"}, True),
    ("middle initial", {"firstname": "Amy J.", "lastname": "Lin", "company": "Acme"},
     {"firstname": "Amy", "lastname": "Lin", "company": "Acme"}, True),
    ("TW company short name", {"firstname": "美", "lastname": "林", "company": "宏達電"},
     {"firstname": "美", "lastname": "林", "company": "宏達國際電子股份有限公司"}, True),
    ("accents", {"firstname": "José", "lastname": "Pérez", "company": "Acme"},
     {"firstname": "Jose", "lastname": "Perez", "company": "Acme"}, True),
    ("email case only", {"email": "Amy@Ex.com"}, {"email": "amy@ex.com"}, True),
    ("different people, same company", {"firstname": "Amy", "lastname": "Lin", "company": "Acme"},
     {"firstname": "Bob", "lastname": "Lin", "company": "Acme"}, False),
]
EMAILS = [("space inside", "amy lin@ex.com", True), ("no TLD", "amy@localhost", True),
          ("numeric TLD", "amy@ex.123", True), ("subdomain", "amy@mail.ex.co.uk", False)]


def main():
    ok = 0
    for desc, a, b, exp in DUPS:
        res = run_audit(from_dict({"contacts": [{"id": "1", "properties": a}, {"id": "2", "properties": b}]}),
                        as_of=AS_OF)
        got = {f["id"]: f for f in res["findings"]}["A3"]["count"] == 2
        ok += got == exp
        print(f"  {'OK  ' if got == exp else 'MISS'} dup: {desc} (expected {exp}, got {got})")
    for desc, email, exp in EMAILS:
        data = {"contacts": [{"id": "1", "properties": {"email": email, "hs_marketable_status": "true"}}]}
        got = bool({f["id"]: f for f in run_audit(from_dict(data), as_of=AS_OF)["findings"]}["A4"]["invalid_ids"])
        ok += got == exp
        print(f"  {'OK  ' if got == exp else 'MISS'} email invalid: {desc} (expected {exp}, got {got})")
    print(f"HELDOUT {ok}/{len(DUPS) + len(EMAILS)}")


if __name__ == "__main__":
    main()
