import json
import sys
import tempfile
import time
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))
sys.path.insert(0, str(ROOT.parent / "evalcore"))

from crm_audit import cli  # noqa: E402
from crm_audit.audit import fix_csv, run_audit  # noqa: E402
from crm_audit.model import from_dict, load  # noqa: E402
from crm_audit.report import to_html, to_markdown  # noqa: E402
from crm_audit.synth import AS_OF, make_portal  # noqa: E402
from evalcore.guardrails import redact  # noqa: E402  (reused component: PII scan of our own outputs)


def precision_recall(found, truth):
    found, truth = set(found), set(truth)
    tp = len(found & truth)
    p = tp / len(found) if found else (1.0 if not truth else 0.0)
    r = tp / len(truth) if truth else 1.0
    return p, r


class GroundTruthTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.raw, cls.truth = make_portal(5000, seed=7)
        cls.res = run_audit(from_dict(cls.raw), as_of=AS_OF, price_per_1000=10.0)
        cls.by_id = {f["id"]: f for f in cls.res["findings"]}

    def test_every_check_precision_recall(self):
        scores = {}
        for cid, truth_ids in self.truth.items():
            p, r = precision_recall(self.by_id[cid]["affected_ids"], truth_ids)
            scores[cid] = (round(p, 3), round(r, 3))
            self.assertGreaterEqual(p, 0.95, f"{cid} precision {p}")
            self.assertGreaterEqual(r, 0.95, f"{cid} recall {r}")
        print("\nprecision/recall per check:", scores)

    def test_traps_not_flagged(self):
        a7 = self.by_id["A7"]
        self.assertEqual(len(a7["stats_unknown_ids"]), 2)  # reported, not silently passed
        self.assertNotIn("705", self.by_id["A8"]["affected_ids"])  # empty dynamic list

    def test_loader_survives_bad_records(self):
        issues = self.res["data_issues"]
        self.assertEqual(issues.get("contact_without_id_skipped"), 2)
        self.assertEqual(issues.get("contact_properties_not_object"), 1)
        self.assertEqual(issues.get("archived_contact_skipped"), 1)
        self.assertGreaterEqual(issues.get("unparsable_engagement_dates", 0), 1)

    def test_savings_uses_only_user_price(self):
        s = self.res["savings"]
        self.assertEqual(s["removable_marketing_contacts"], len(self.truth["A1"]))
        self.assertAlmostEqual(s["estimated_monthly_saving"], len(self.truth["A1"]) / 1000 * 10.0, places=2)
        self.assertIsNone(run_audit(from_dict(self.raw), as_of=AS_OF)["savings"])

    def test_outputs_contain_no_pii(self):
        for text in (to_html(self.res), to_markdown(self.res), fix_csv(self.res), json.dumps(self.res)):
            _, kinds = redact(text)
            self.assertNotIn("email", kinds)
            self.assertNotIn("phone", kinds)
            self.assertNotIn("First1", text)

    def test_html_escapes(self):
        res = dict(self.res, findings=[dict(self.res["findings"][0], title="<script>x</script>")])
        self.assertNotIn("<script>x", to_html(res))


class RobustnessTests(unittest.TestCase):
    def test_empty_and_odd_inputs(self):
        for data in ({}, {"contacts": None}, {"contacts": [None, 5, "x"]}, {"workflows": [1], "lists": ["x"]}):
            res = run_audit(from_dict(data), as_of=AS_OF)
            self.assertEqual(res["totals"]["contacts"], 0)
            self.assertEqual(res["health_score"], 100)
        with self.assertRaises(ValueError):
            from_dict([])

    def test_epoch_ms_and_non_utf8(self):
        old_ms = str(int((AS_OF.timestamp() - 500 * 86400) * 1000))
        data = {"contacts": [{"id": "1", "properties": {"email": "a@b.co", "hs_marketable_status": "true",
                                                         "hs_email_last_open_date": old_ms}}]}
        res = run_audit(from_dict(data), as_of=AS_OF)
        self.assertEqual({f["id"]: f["count"] for f in res["findings"]}["A2"], 1)
        with tempfile.TemporaryDirectory() as d:
            p = Path(d) / "p.json"
            p.write_bytes(json.dumps(data).encode("utf-8").replace(b"a@b.co", b"a\xff@b.co"))
            self.assertIn("non_utf8_bytes_replaced", run_audit(load(p), as_of=AS_OF)["data_issues"])

    def test_cli_end_to_end_and_bad_input(self):
        import contextlib
        import io
        with tempfile.TemporaryDirectory() as d:
            portal = Path(d) / "portal.json"
            with contextlib.redirect_stdout(io.StringIO()):
                self.assertEqual(cli.main(["synth", str(portal), "--contacts", "500"]), 0)
                self.assertEqual(cli.main(["audit", str(portal), "--as-of", "2026-11-30", "--price-per-1000",
                                           "8", "--html", str(Path(d) / "r.html"), "--fix-csv",
                                           str(Path(d) / "f.csv")]), 0)
            self.assertTrue((Path(d) / "r.html").read_text(encoding="utf-8").startswith("<!doctype html>"))
            (Path(d) / "bad.json").write_text("{not json", encoding="utf-8")
            with contextlib.redirect_stderr(io.StringIO()):
                self.assertEqual(cli.main(["audit", str(Path(d) / "bad.json")]), 2)

    def test_performance_50k(self):
        raw, _ = make_portal(50000, seed=3)
        t0 = time.perf_counter()
        run_audit(from_dict(raw), as_of=AS_OF)
        secs = time.perf_counter() - t0
        print(f"\n50k contacts audited in {secs:.2f}s")
        self.assertLess(secs, 10)


if __name__ == "__main__":
    unittest.main()
