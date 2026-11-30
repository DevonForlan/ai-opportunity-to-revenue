"""JUnit XML for CI systems: one <testsuite> per suite, one <testcase> per case, failed checks in <failure>."""
from __future__ import annotations

import xml.etree.ElementTree as ET


def to_junit(results: dict, comparison: dict | None = None) -> str:
    cases = results["cases"]
    regressed = {}
    if comparison:
        for r in comparison["regressions"]:
            regressed.setdefault(r["case"], []).append(r)
    failures = sum(1 for c in cases if not c["passed"] and not c.get("error"))
    errors = sum(1 for c in cases if c.get("error"))
    total_s = sum(c.get("latency_ms") or 0 for c in cases) / 1000
    root = ET.Element("testsuites")
    suite = ET.SubElement(root, "testsuite", name=str(results.get("suite")), tests=str(len(cases)),
                          failures=str(failures), errors=str(errors), time=f"{total_s:.3f}")
    for c in cases:
        tc = ET.SubElement(suite, "testcase", classname=str(results.get("suite")), name=str(c["id"]),
                           time=f"{(c.get('latency_ms') or 0) / 1000:.3f}")
        if c.get("error"):
            ET.SubElement(tc, "error", message=str(c["error"])[:300]).text = str(c["error"])
        elif not c["passed"]:
            failed = [ch for ch in c["checks"] if not ch["passed"]]
            msg = "; ".join(f"[{ch['severity']}] {ch['type']} {ch.get('path') or ''}: {ch['detail']}".strip()
                            for ch in failed)
            if c["id"] in regressed:
                msg = f"REGRESSION ({len(regressed[c['id']])}) — " + msg
            ET.SubElement(tc, "failure", message=msg[:500], type="check_failed").text = msg
        if c.get("flaky"):
            ET.SubElement(tc, "system-out").text = "flaky: verdicts differed across repeats"
    return ET.tostring(root, encoding="unicode", xml_declaration=False)
