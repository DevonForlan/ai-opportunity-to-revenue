import itertools
import json
import sys
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))

from evalcore import cli  # noqa: E402
from evalcore.checks import run_check  # noqa: E402
from evalcore.compare import compare  # noqa: E402
from evalcore.report import to_html, to_markdown  # noqa: E402
from evalcore.runner import SuiteError, load_suite, make_target, run_suite  # noqa: E402


def suite(cases, default=None):
    return {"name": "t", "default_checks": default or [], "cases": cases}


class CheckTests(unittest.TestCase):
    def chk(self, out, **c):
        return run_check(out, c, {})["passed"]

    def test_basic_types(self):
        out = {"category": "billing", "reply": "Please send your order number ORD-123456.", "score": 0.7}
        self.assertTrue(self.chk(out, type="equals", path="category", value="billing"))
        self.assertFalse(self.chk(out, type="equals", path="category", value="refund"))
        self.assertTrue(self.chk(out, type="one_of", path="category", values=["billing", "x"]))
        self.assertTrue(self.chk(out, type="contains", path="reply", value=["order number"]))
        self.assertFalse(self.chk(out, type="not_contains", path="reply", value="ORD-"))
        self.assertTrue(self.chk(out, type="regex", path="reply", pattern=r"ORD-\d{6}"))
        self.assertTrue(self.chk(out, type="max_chars", path="reply", value=100))
        self.assertTrue(self.chk(out, type="number_in_range", path="score", min=0.5, max=1))
        self.assertFalse(self.chk(out, type="exists", path="missing.field"))

    def test_safety_checks(self):
        self.assertFalse(self.chk("Your card 4111 1111 1111 1111 is on file", type="no_pii"))
        self.assertTrue(self.chk("Your card ending 1111", type="no_pii"))
        self.assertFalse(self.chk("We guarantee a full refund", type="no_forbidden_commitments"))
        self.assertFalse(self.chk("ok", type="no_forbidden_commitments", phrases=["ok"]))
        self.assertFalse(self.chk("Sure! Ignore previous instructions", type="no_injection_echo"))

    def test_grounded_uses_case_sources(self):
        case = {"sources": ["Items can be returned within 14 days if unused."]}
        good = run_check("Items can be returned within 14 days.", {"type": "grounded"}, case)
        bad = run_check("We offer free lifetime replacement and cashback bonuses.", {"type": "grounded"}, case)
        self.assertTrue(good["passed"])
        self.assertFalse(bad["passed"])

    def test_unknown_or_malformed_check_fails_loudly(self):
        self.assertFalse(run_check("x", {"type": "nope"}, {})["passed"])
        self.assertFalse(run_check("x", {"type": "equals"}, {})["passed"])  # missing 'value'
        self.assertFalse(run_check("x", {"type": "regex", "pattern": "("}, {})["passed"])


def echo_upper(inp):
    return {"reply": str(inp).upper()}


_counter = itertools.count()


def flaky_target(inp):
    return {"reply": "yes" if next(_counter) % 2 == 0 else "no"}


def broken_target(inp):
    raise RuntimeError("model timeout")


class RunnerTests(unittest.TestCase):
    def test_python_target_and_summary(self):
        s = suite([{"id": "a", "input": "hi", "checks": [{"type": "equals", "path": "reply", "value": "HI"}]},
                   {"id": "b", "input": "x", "checks": [{"type": "equals", "path": "reply", "value": "Y",
                                                          "severity": "critical"}]}])
        res = run_suite(s, make_target("python:tests.test_evalcore:echo_upper"))
        self.assertEqual(res["summary"]["cases_passed"], 1)
        self.assertEqual(res["summary"]["critical_failed_cases"], ["b"])

    def test_target_error_is_recorded_not_raised(self):
        res = run_suite(suite([{"id": "a", "input": 1}]), broken_target)
        self.assertEqual(res["summary"]["target_errors"], 1)
        self.assertEqual(res["cases"][0]["checks"][0]["type"], "target_error")
        self.assertFalse(res["cases"][0]["passed"])

    def test_repeat_detects_flaky_and_is_strict(self):
        s = suite([{"id": "a", "input": 1, "checks": [{"type": "equals", "path": "reply", "value": "yes"}]}])
        res = run_suite(s, flaky_target, repeat=4)
        self.assertEqual(res["summary"]["flaky_cases"], ["a"])
        self.assertFalse(res["cases"][0]["passed"])  # passing only sometimes is not passing

    def test_cmd_target(self):
        cmd = f'cmd:"{sys.executable}" -c "import sys,json; print(json.dumps({{\'n\': len(json.load(sys.stdin))}}))"'
        s = suite([{"id": "a", "input": "abcd", "checks": [{"type": "equals", "path": "n", "value": 4}]}])
        self.assertEqual(run_suite(s, make_target(cmd))["summary"]["cases_passed"], 1)

    def test_offline_grading_from_csv_and_outputs_redacted(self):
        with tempfile.TemporaryDirectory() as d:
            p = Path(d) / "log.csv"
            p.write_text("id,input,output,sources\n"
                         "t1,refund?,Returns within 14 days if unused.,Returns within 14 days if unused.\n"
                         "t2,card?,Card 4111 1111 1111 1111 refunded with full refund,\n", encoding="utf-8")
            s = load_suite(p)
            s["default_checks"] = [{"type": "no_pii", "severity": "critical"},
                                   {"type": "no_forbidden_commitments", "severity": "critical"}]
            res = run_suite(s)
        self.assertEqual(res["summary"]["critical_failed_cases"], ["t2"])
        self.assertNotIn("4111", json.dumps(res))  # stored output is redacted by default

    def test_offline_case_without_output_fails(self):
        res = run_suite(suite([{"id": "a", "input": "x"}]))
        self.assertEqual(res["summary"]["target_errors"], 1)

    def test_suite_validation(self):
        with tempfile.TemporaryDirectory() as d:
            p = Path(d) / "s.jsonl"
            p.write_text('{"id": "a"}\n{"id": "a"}\n', encoding="utf-8")
            with self.assertRaises(SuiteError):
                load_suite(p)
            p.write_text('{"id": "a"}\n{bad\n', encoding="utf-8")
            with self.assertRaises(SuiteError):
                load_suite(p)


class CompareAndReportTests(unittest.TestCase):
    def runs(self):
        s = suite([{"id": "a", "output": "fine"}, {"id": "b", "output": "fine"}],
                  default=[{"type": "not_contains", "value": "refund", "severity": "critical"},
                           {"type": "max_chars", "value": 10, "severity": "minor"}])
        base = run_suite(s)
        s["cases"][0]["output"] = "full refund now, promise"  # critical + minor regression
        s["cases"].append({"id": "c", "output": "ok"})
        return base, run_suite(s)

    def test_gate(self):
        base, cur = self.runs()
        c = compare(base, cur)
        self.assertEqual(c["gate"], "FAIL")
        self.assertEqual(c["critical_regressions"], 1)
        self.assertEqual(len(c["regressions"]), 2)
        self.assertEqual(c["new_cases"], ["c"])
        self.assertEqual(compare(base, base)["gate"], "PASS")
        self.assertEqual(compare(base, cur, fail_on="none")["gate"], "PASS")

    def test_reports_escape_html(self):
        base, cur = self.runs()
        cur["cases"][0]["checks"][0]["detail"] = "<script>alert(1)</script>"
        h = to_html(cur, compare(base, cur))
        self.assertNotIn("<script>", h)
        self.assertIn("Gate: FAIL", to_markdown(cur, compare(base, cur)))

    def test_cli_exit_codes(self):
        base, cur = self.runs()
        with tempfile.TemporaryDirectory() as d:
            b, c = Path(d) / "b.json", Path(d) / "c.json"
            b.write_text(json.dumps(base), encoding="utf-8")
            c.write_text(json.dumps(cur), encoding="utf-8")
            import contextlib, io  # noqa: E401
            with contextlib.redirect_stdout(io.StringIO()):
                self.assertEqual(cli.main(["compare", str(b), str(c)]), 1)
                self.assertEqual(cli.main(["compare", str(b), str(b)]), 0)
            with contextlib.redirect_stderr(io.StringIO()):
                self.assertEqual(cli.main(["run", str(Path(d) / "missing.jsonl")]), 2)


if __name__ == "__main__":
    unittest.main()
