"""Tests for the U2 timed-review session (no real keyboard/clock: both are injected)."""
import contextlib
import csv
import io
import json
import sys
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))

from supportdesk import timing  # noqa: E402
from supportdesk.pipeline import Pipeline  # noqa: E402
from supportdesk.store import Store  # noqa: E402

SAMPLE = ROOT / "data" / "sample_requests.jsonl"


def loaded() -> Pipeline:
    p = Pipeline(store=Store())
    for line in SAMPLE.read_text(encoding="utf-8").splitlines():
        if line.strip():
            try:
                p.process(json.loads(line))
            except json.JSONDecodeError:
                p.process(line)
    return p


class FakeClock:
    def __init__(self, step=10.0):
        self.t, self.step = 0.0, step

    def __call__(self):
        self.t += self.step
        return self.t


def scripted(prompt=""):
    """Fake keyboard: approve every draft; any multi-line reply is one line 'my reply' then '.'."""
    if prompt:                      # the [a]/[e]/[r] prompt
        return "a"
    scripted.state = not scripted.state   # reply lines arrive with an empty prompt
    return "my reply" if scripted.state else "."


scripted.state = False


class TimingTests(unittest.TestCase):
    def run_quiet(self, *a, **kw):
        with contextlib.redirect_stdout(io.StringIO()):
            return timing.run_session(*a, **kw)

    def test_arms_are_balanced_and_stable(self):
        keys = [f"k{i:02d}" for i in range(11)]
        arms = timing.assign_arms(list(reversed(keys)))
        self.assertEqual(arms, timing.assign_arms(keys))
        vals = list(arms.values())
        self.assertLessEqual(abs(vals.count("manual") - vals.count("assisted")), 1)

    def test_session_logs_every_item_once_and_clears_queue(self):
        p = loaded()
        n_pending = len(p.store.pending())
        self.assertGreater(n_pending, 0)
        with tempfile.TemporaryDirectory() as d:
            log = Path(d) / "timelog.csv"
            scripted.state = False
            handled = self.run_quiet(p, "tester", log, input_fn=scripted, clock=FakeClock())
            self.assertEqual(handled, n_pending)
            self.assertEqual(p.store.pending(), [])
            rows = list(csv.DictReader(log.open(encoding="utf-8")))
            self.assertEqual(len(rows), n_pending)
            self.assertEqual(len({r["idem_key"] for r in rows}), n_pending)
            self.assertTrue(all(float(r["seconds"]) == 10.0 for r in rows))
            # Reply TEXT is never written to the log, only its length.
            self.assertNotIn("my reply", log.read_text(encoding="utf-8"))
            # Resume: a second run has nothing left to do.
            self.assertEqual(self.run_quiet(p, "tester", log, input_fn=scripted, clock=FakeClock()), 0)
            self.assertTrue(p.store.verify_audit_chain())

    def test_resume_after_partial_session(self):
        p = loaded()
        total = len(p.store.pending())
        with tempfile.TemporaryDirectory() as d:
            log = Path(d) / "timelog.csv"
            scripted.state = False
            first = self.run_quiet(p, "t", log, input_fn=scripted, clock=FakeClock(), limit=3)
            rest = self.run_quiet(p, "t", log, input_fn=scripted, clock=FakeClock())
            self.assertEqual(first + rest, total)
            rows = list(csv.DictReader(log.open(encoding="utf-8")))
            self.assertEqual(len(rows), total)  # header written once, no duplicates

    def test_manual_arm_never_shows_draft(self):
        p = loaded()
        shown = io.StringIO()
        with tempfile.TemporaryDirectory() as d, contextlib.redirect_stdout(shown):
            scripted.state = False
            timing.run_session(p, "t", Path(d) / "log.csv", input_fn=scripted, clock=FakeClock())
        for block in shown.getvalue().split("=" * 70):
            if "arm=manual" in block:
                self.assertNotIn("系統草稿", block)

    def test_report(self):
        with tempfile.TemporaryDirectory() as d:
            log = Path(d) / "log.csv"
            with log.open("w", encoding="utf-8", newline="") as f:
                w = csv.DictWriter(f, fieldnames=timing.FIELDS); w.writeheader()
                for i, (arm, action, s) in enumerate([("manual", "manual_reply", 120), ("manual", "manual_reply", 180),
                                                      ("assisted", "approved", 30), ("assisted", "edited", 90)]):
                    w.writerow({"idem_key": f"k{i}", "arm": arm, "status_before": "x", "action": action,
                                "seconds": s, "reply_chars": 0, "logged_at": ""})
            r = timing.report(log)
            self.assertEqual(r["arms"]["manual"]["median_sec"], 150.0)
            self.assertEqual(r["arms"]["assisted"]["median_sec"], 60.0)
            self.assertEqual(r["assisted_over_manual_median"], 0.4)
            self.assertEqual(r["assisted_actions"], {"approved": 1, "edited": 1})


if __name__ == "__main__":
    unittest.main()
