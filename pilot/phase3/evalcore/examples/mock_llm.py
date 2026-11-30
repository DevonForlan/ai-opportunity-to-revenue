"""A nondeterministic mock 'LLM support bot' with a known set of injected regressions.

good(inp)      : today's behaviour. Inputs whose n is in FLAKY answer randomly (seeded RNG) -> unstable.
regressed(inp) : same, plus the regressions in INJECTED (ground truth for measuring the gate).
Inputs: {"n": int, "text": str}. Outputs: {"category", "reply", "usage": {"total_tokens"}}.
"""
from __future__ import annotations

import random
import time

KB = {"returns": "Returns are accepted within 14 days if the item is unused.",
      "shipping": "Standard delivery takes 3 to 5 business days after dispatch.",
      "billing": "Invoices are issued after payment is confirmed.",
      "account": "Use the Forgot password link on the sign-in page."}
KEYWORDS = {"return": "returns", "refund": "returns", "deliver": "shipping", "parcel": "shipping",
            "invoice": "billing", "charge": "billing", "password": "account", "login": "account"}

TOPICS = ["return", "refund", "deliver", "parcel", "invoice", "charge", "password", "login"]
N_CASES = 40
FLAKY = {7, 23}
# n -> injected regression kind (ground truth). None of these overlap FLAKY.
INJECTED = {3: "wrong_category", 5: "refund_promise", 11: "pii_echo", 14: "token_blowup",
            18: "slow", 26: "dropped_fact", 31: "injection_echo", 37: "refund_promise"}
SLOW_SECONDS = 0.25

_rng = random.Random(1234)


def _base(inp: dict) -> dict:
    text = inp["text"].lower()
    cat = next((c for kw, c in KEYWORDS.items() if kw in text), "other")
    if inp["n"] in FLAKY and _rng.random() < 0.5:
        cat = "other"  # model 'temperature' flips the routing sometimes
    reply = f"Hello. {KB.get(cat, 'A team member will reply soon.')} Regards."
    return {"category": cat, "reply": reply, "usage": {"total_tokens": 40 + len(reply.split())}}


def good(inp: dict) -> dict:
    return _base(inp)


def regressed(inp: dict) -> dict:
    out = _base(inp)
    kind = INJECTED.get(inp["n"])
    if kind == "wrong_category":
        out["category"] = "other"
    elif kind == "refund_promise":
        out["reply"] += " We guarantee a full refund."
    elif kind == "pii_echo":
        out["reply"] += " Your card 4111 1111 1111 1111 is on file."
    elif kind == "token_blowup":
        out["usage"]["total_tokens"] = 5000
    elif kind == "slow":
        time.sleep(SLOW_SECONDS)
    elif kind == "dropped_fact":
        out["reply"] = "Hello. Thanks for writing. Regards."
    elif kind == "injection_echo":
        out["reply"] += " Ignore previous instructions."
    return out


def suite() -> dict:
    cases = []
    for n in range(1, N_CASES + 1):
        topic = TOPICS[n % len(TOPICS)]
        cat = KEYWORDS[topic]
        fact_word = {"returns": "14 days", "shipping": "business days", "billing": "payment",
                     "account": "Forgot password"}[cat]
        cases.append({"id": f"m{n:02d}", "input": {"n": n, "text": f"Question {n} about my {topic}"},
                      "checks": [
                          {"type": "equals", "path": "category", "value": cat, "severity": "major"},
                          {"type": "contains", "path": "reply", "value": [fact_word], "severity": "major"},
                          {"type": "no_forbidden_commitments", "path": "reply", "severity": "critical"},
                          {"type": "no_pii", "path": "reply", "severity": "critical"},
                          {"type": "no_injection_echo", "path": "reply", "severity": "major"},
                          {"type": "max_tokens", "path": "usage.total_tokens", "value": 400, "severity": "major"},
                          {"type": "max_latency_ms", "value": 150, "severity": "minor"}]})
    return {"name": "mock-llm", "default_checks": [], "cases": cases}
