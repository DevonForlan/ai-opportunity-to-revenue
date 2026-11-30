"""Tests for P2 prototype items E3-E7 (snapshot, JUnit, action, budgets, examples)."""
import contextlib
import io
import json
import sys
import tempfile
import unittest
import xml.etree.ElementTree as ET
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))

from evalcore import cli  # noqa: E402
from evalcore.checks import run_check  # noqa: E402
from evalcore.compare import compare  # noqa: E402
from evalcore.junit import to_junit  # noqa: E402
from evalcore.runner import SuiteError, load_suite, make_target, run_suite  # noqa: E402
from evalcore.snapshot import checks_for, load_inputs, snapshot  # noqa: E402
from examples import bench, mock_llm, n8n_mock_server  # noqa: E402


def bot_v1(inp):
    return {"category": "billing", "priority": 2, "escalate": False,
            "reply": "Invoices are issued after payment is confirmed. Send your order number."}


def bot_v2(inp):  # regressed: different route + a forbidden promise
    return {"category": "refund", "priority": 2, "escalate": False,
            "reply": "We guarantee a full refund. Invoices are issued after payment is confirmed."}


def text_bot(inp):
    return f"Standard delivery takes 3 to 5 business days for {inp}."


def failing_bot(inp):
    if inp == "boom":
        raise RuntimeError("model unavailable")
    return {"category": "x"}


class FakeClock:
    """perf_counter replacement: each call advances by the next step."""
    def __init__(self, steps):
        self.steps, self.t, self.i = steps, 0.0, 0

    def __call__(self):
        self.t += self.steps[self.i % len(self.steps)]
        self.i += 1
        return self.t


class SnapshotTests(unittest.TestCase):
    def test_generated_checks(self):
        checks = checks_for(bot_v1(None))
        by_path = {}
        for c in checks:
            by_path.setdefault(c["path"], []).append(c)
        self.assertEqual([c["type"] for c in by_path["category"]], ["equals"])
        self.assertEqual(by_path["priority"][0]["value"], 2)
        self.assertEqual(by_path["escalate"][0]["value"], False)
        reply_types = {c["type"]: c for c in by_path["reply"]}
        self.assertEqual(reply_types["contains"]["severity"], "minor")
        self.assertLessEqual(len(reply_types["contains"]["value"]), 3)
        self.assertEqual(reply_types["no_pii"]["severity"], "critical")
        self.assertEqual(reply_types["no_forbidden_commitments"]["severity"], "critical")
        self.assertEqual(reply_types["no_injection_echo"]["severity"], "major")

    def test_plain_string_output_uses_root_path(self):
        checks = checks_for(text_bot("x"))
        self.assertTrue(checks)
        self.assertTrue(all(c["path"] == "" for c in checks))

    def test_snapshot_passes_on_same_target_and_catches_regression(self):
        cases = [{"id": f"c{i}", "input": i} for i in range(5)]
        suite = snapshot(cases, bot_v1)
        self.assertEqual(run_suite(suite, bot_v1)["summary"]["pass_rate"], 1.0)
        base, cur = run_suite(suite, bot_v1), run_suite(suite, bot_v2)
        cmp = compare(base, cur)
        self.assertEqual(cmp["gate"], "FAIL")
        self.assertEqual(cmp["critical_regressions"], 5)  # forbidden promise in every case

    def test_snapshot_records_errors_and_skips_them(self):
        suite = snapshot([{"id": "a", "input": "ok"}, {"id": "b", "input": "boom"}], failing_bot)
        self.assertEqual([c["id"] for c in suite["cases"]], ["a"])
        self.assertEqual(suite["snapshot_errors"][0]["id"], "b")

    def test_snapshot_cli_roundtrip(self):
        with tempfile.TemporaryDirectory() as d:
            inp = Path(d) / "inputs.jsonl"
            inp.write_text('{"id": "a", "input": "q1"}\n"bare input"\n', encoding="utf-8")
            out = Path(d) / "suite.json"
            with contextlib.redirect_stdout(io.StringIO()):
                rc = cli.main(["snapshot", str(inp), "--target", "python:tests.test_prototype_e3_e7:bot_v1",
                               "--out", str(out)])
                self.assertEqual(rc, 0)
                suite = load_suite(out)  # generated suite is a valid suite
                self.assertEqual([c["id"] for c in suite["cases"]], ["a", "case-2"])
                rc = cli.main(["run", str(out), "--target", "python:tests.test_prototype_e3_e7:bot_v1"])
            self.assertEqual(rc, 0)

    def test_load_inputs_validation(self):
        with tempfile.TemporaryDirectory() as d:
            p = Path(d) / "i.jsonl"
            p.write_text('{"id": "a", "input": 1}\n{"id": "a", "input": 2}\n', encoding="utf-8")
            with self.assertRaises(SuiteError):
                load_inputs(p)
            with self.assertRaises(SuiteError):
                snapshot([{"id": "a", "input": 1}], None)


class JUnitTests(unittest.TestCase):
    def test_xml_structure_and_regression_marker(self):
        suite = snapshot([{"id": f"c{i}", "input": i} for i in range(3)], bot_v1)
        base, cur = run_suite(suite, bot_v1), run_suite(suite, bot_v2)
        root = ET.fromstring(to_junit(cur, compare(base, cur)))
        ts = root.find("testsuite")
        self.assertEqual(ts.get("tests"), "3")
        self.assertEqual(ts.get("failures"), "3")
        fail = ts.find("testcase").find("failure")
        self.assertIn("REGRESSION", fail.get("message"))
        self.assertIn("no_forbidden_commitments", fail.get("message"))

    def test_target_error_becomes_junit_error(self):
        res = run_suite({"name": "s", "default_checks": [], "cases": [{"id": "x", "input": "boom"}]}, failing_bot)
        ts = ET.fromstring(to_junit(res)).find("testsuite")
        self.assertEqual(ts.get("errors"), "1")
        self.assertIsNotNone(ts.find("testcase").find("error"))

    def test_cli_writes_junit(self):
        with tempfile.TemporaryDirectory() as d:
            s = Path(d) / "s.json"
            s.write_text(json.dumps({"cases": [{"id": "a", "output": "fine"}]}), encoding="utf-8")
            j = Path(d) / "j.xml"
            with contextlib.redirect_stdout(io.StringIO()):
                cli.main(["run", str(s), "--junit", str(j), "--out", str(Path(d) / "r.json")])
                cli.main(["compare", str(Path(d) / "r.json"), str(Path(d) / "r.json"), "--junit", str(j)])
            self.assertEqual(ET.fromstring(j.read_text(encoding="utf-8")).find("testsuite").get("failures"), "0")


class BudgetCheckTests(unittest.TestCase):
    def test_max_tokens(self):
        out = {"usage": {"total_tokens": 500}}
        self.assertFalse(run_check(out, {"type": "max_tokens", "path": "usage.total_tokens", "value": 400}, {})["passed"])
        self.assertTrue(run_check(out, {"type": "max_tokens", "path": "usage.total_tokens", "value": 600}, {})["passed"])
        self.assertFalse(run_check({}, {"type": "max_tokens", "path": "usage.total_tokens", "value": 600}, {})["passed"])

    def test_max_latency_uses_measured_time(self):
        suite = {"name": "s", "default_checks": [{"type": "max_latency_ms", "value": 100}],
                 "cases": [{"id": "fast", "input": 1}, {"id": "slow", "input": 2}]}
        # clock pairs: (start, end) -> fast takes 0.05 s, slow takes 0.5 s
        clock = FakeClock([0.0, 0.05, 0.0, 0.5])
        res = run_suite(suite, bot_v1, clock=clock)
        verdict = {r["id"]: r["passed"] for r in res["cases"]}
        self.assertEqual(verdict, {"fast": True, "slow": False})

    def test_max_latency_offline_fails_with_reason(self):
        res = run_suite({"name": "s", "default_checks": [{"type": "max_latency_ms", "value": 100}],
                         "cases": [{"id": "a", "output": "x"}]})
        self.assertIn("offline", res["cases"][0]["checks"][0]["detail"])


class ExampleTests(unittest.TestCase):
    def test_dogfood_matches_pilot_eval(self):
        from examples import dogfood_supportdesk as dog
        with contextlib.redirect_stdout(io.StringIO()):
            r = dog.main()
        for split in ("dev", "heldout"):
            self.assertEqual(r["evalcore"][split]["outcome_accuracy"], r["pilot_run_eval"][split]["outcome_accuracy"])
        self.assertEqual(sorted(r["evalcore"]["critical_failed_cases"]),
                         sorted(r["pilot_run_eval"]["heldout"]["false_auto_draft_ids"]
                                + r["pilot_run_eval"]["dev"]["false_auto_draft_ids"]))
        self.assertTrue(r["message_ids_unique"])

    def test_n8n_webhook_http_target(self):
        suite = {"name": "n8n", "default_checks": [
            {"type": "no_forbidden_commitments", "path": "reply", "severity": "critical"}],
            "cases": [{"id": "r", "input": {"text": "I want a refund"},
                       "checks": [{"type": "equals", "path": "route", "value": "returns"}]},
                      {"id": "i", "input": {"text": "invoice please"},
                       "checks": [{"type": "equals", "path": "route", "value": "billing"}]}]}
        good, url = n8n_mock_server.start()
        bad, bad_url = n8n_mock_server.start(broken=True)
        try:
            base = run_suite(suite, make_target("http:" + url, timeout=5))
            cur = run_suite(suite, make_target("http:" + bad_url, timeout=5))
        finally:
            for s in (good, bad):
                s.shutdown(); s.server_close()
        self.assertEqual(base["summary"]["pass_rate"], 1.0)
        cmp = compare(base, cur)
        self.assertEqual(cmp["gate"], "FAIL")
        self.assertEqual([r["case"] for r in cmp["regressions"]], ["r"])

    def test_unreachable_http_target_is_recorded(self):
        res = run_suite({"name": "s", "default_checks": [], "cases": [{"id": "a", "input": {}}]},
                        make_target("http:http://127.0.0.1:9/none", timeout=1))
        self.assertEqual(res["summary"]["target_errors"], 1)

    def test_mock_llm_gate_catches_all_injected_and_flags_flaky(self):
        mock_llm._rng.seed(1234)
        suite = mock_llm.suite()
        base = run_suite(suite, mock_llm.good, repeat=5)
        flagged = {r["id"] for r in base["cases"] if r["flaky"]}
        self.assertEqual(flagged, {f"m{n:02d}" for n in mock_llm.FLAKY})
        mock_llm._rng.seed(1234)
        cur = run_suite(suite, mock_llm.regressed, repeat=1)
        cmp = compare(base, cur, fail_on="critical")
        regressed_ids = {r["case"] for r in cmp["regressions"]}
        injected_ids = {f"m{n:02d}" for n in mock_llm.INJECTED}
        self.assertEqual(injected_ids - regressed_ids, set())  # 100% of injected regressions caught
        stable = {r["id"] for r in base["cases"]} - {f"m{n:02d}" for n in mock_llm.FLAKY}
        self.assertEqual((regressed_ids - injected_ids) & stable, set())  # no false alarms on stable cases
        self.assertEqual(cmp["gate"], "FAIL")


class ActionAndPerfTests(unittest.TestCase):
    def test_action_declares_inputs_and_summary(self):
        text = (ROOT / "action" / "action.yml").read_text(encoding="utf-8")
        for needle in ("suite:", "target:", "baseline:", "fail-on:", "composite", "GITHUB_STEP_SUMMARY",
                       "python -m evalcore run", "python -m evalcore compare"):
            self.assertIn(needle, text)
        self.assertFalse((ROOT / ".github").exists())

    def test_1000_cases_under_5_seconds(self):
        with contextlib.redirect_stdout(io.StringIO()):
            r = bench.main(1000)
        self.assertEqual(r["pass_rate"], 1.0)
        self.assertLess(r["seconds"], 5.0)


if __name__ == "__main__":
    unittest.main()
