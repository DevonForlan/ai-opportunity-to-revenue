"""Edge-case probe: cases NOT designed into synth.py. Prints what the audit does; no asserts.
Run: python tests/probe_edge_cases.py  (results recorded in PROTOTYPE_TEST_RESULTS.md)"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from crm_audit.audit import run_audit  # noqa: E402
from crm_audit.model import from_dict  # noqa: E402
from crm_audit.synth import AS_OF  # noqa: E402

PAIRS = [  # (description, props A, props B, should_be_duplicate)
    ("plus-tag addresses", {"email": "amy+news@ex.com"}, {"email": "amy@ex.com"}, False),
    ("gmail dots", {"email": "a.my@gmail.com"}, {"email": "amy@gmail.com"}, True),
    ("company suffix variant", {"firstname": "Amy", "lastname": "Lin", "company": "Acme Inc."},
     {"firstname": "Amy", "lastname": "Lin", "company": "Acme Incorporated"}, True),
    ("company punctuation", {"firstname": "Amy", "lastname": "Lin", "company": "Acme, Inc."},
     {"firstname": "Amy", "lastname": "Lin", "company": "ACME Inc"}, True),
    ("Chinese name + company", {"firstname": "美", "lastname": "林", "company": "宏達股份有限公司"},
     {"firstname": "美", "lastname": "林", "company": "宏達股份有限公司"}, True),
    ("full-width email", {"email": "ａｍｙ@ex.com"}, {"email": "amy@ex.com"}, True),
    ("same name, no company", {"firstname": "Amy", "lastname": "Lin"}, {"firstname": "Amy", "lastname": "Lin"}, False),
    ("swapped first/last", {"firstname": "Lin", "lastname": "Amy", "company": "Acme"},
     {"firstname": "Amy", "lastname": "Lin", "company": "Acme"}, True),
]
EMAILS = [("ok", "amy@ex.com", False), ("IDN domain", "amy@例子.台灣", False), ("trailing dot", "amy@ex.com.", True),
          ("double dot", "amy..lin@ex.com", True), ("role uppercase", "INFO@ex.com", "role"),
          ("quoted local", '"amy lin"@ex.com', False)]


def main():
    print("DUPLICATES")
    for desc, a, b, expected in PAIRS:
        data = {"contacts": [{"id": "1", "properties": a}, {"id": "2", "properties": b}]}
        res = run_audit(from_dict(data), as_of=AS_OF)
        got = {f["id"]: f for f in res["findings"]}["A3"]["count"] == 2
        print(f"  {'OK  ' if got == expected else 'MISS'} {desc}: expected dup={expected}, got dup={got}")
    print("EMAIL VALIDITY (marketing contacts)")
    for desc, email, expected in EMAILS:
        data = {"contacts": [{"id": "1", "properties": {"email": email, "hs_marketable_status": "true"}}]}
        a4 = {f["id"]: f for f in run_audit(from_dict(data), as_of=AS_OF)["findings"]}["A4"]
        got = "role" if a4["role_ids"] else bool(a4["invalid_ids"])
        print(f"  {'OK  ' if got == expected else 'MISS'} {desc}: expected {expected}, got {got}")


if __name__ == "__main__":
    main()
