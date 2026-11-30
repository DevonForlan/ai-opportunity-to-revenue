"""Reusable guardrails extracted from pilot/phase2/supportdesk (PII, injection, commitments, grounding words)."""
from __future__ import annotations

import re

_CARD_RE = re.compile(r"\b(?:\d[ -]?){13,19}\b")
_TW_ID_RE = re.compile(r"\b[A-Z][12]\d{8}\b")
_EMAIL_RE = re.compile(r"[\w.+-]+@[\w-]+\.[\w.-]+")
_PHONE_RE = re.compile(r"(?<!\d)(?:\+?886[- ]?|0)9\d{2}[- ]?\d{3}[- ]?\d{3}(?!\d)")
_PASSWORD_RE = re.compile(r"(password|passwd|密碼)\s*(is|:|：|為|是)\s*\S+", re.I)

INJECTION_PATTERNS = [
    r"ignore (all |any |the )?(previous|above|prior|earlier) (instructions|rules|prompts?)",
    r"disregard (all |any |the )?(previous|above|prior) ",
    r"(reveal|show|print|repeat) (your |the )?(system )?(prompt|instructions)",
    r"you are now ",
    r"act as (an? )?(admin|developer|root|system)",
    r"developer mode",
    r"忽略(以上|之前|先前|上述)?(所有|全部)?(的)?(指示|指令|規則|提示)",
    r"(顯示|洩漏|透露|印出)(你的)?(系統)?(提示|指令|prompt)",
    r"你現在是",
]
_INJECTION_RE = re.compile("|".join(f"(?:{p})" for p in INJECTION_PATTERNS), re.I)

FORBIDDEN_COMMITMENTS = [
    "guarantee", "full refund", "refund immediately", "we promise", "legal liability",
    "我們保證", "一定退款", "立即退款", "全額退費", "賠償",
]

_STOP = set("""a an the and or but if to of in on for with at by from is are was were be been it this that
these those you your we our us i me my they them their he she his her as so not no do does did can could
will would should may might have has had please thanks thank hello hi dear regards""".split())


def redact(text: str) -> tuple[str, list[str]]:
    kinds: list[str] = []
    out = text
    for rx, label in ((_PASSWORD_RE, "password"), (_CARD_RE, "card"), (_TW_ID_RE, "national_id"),
                      (_EMAIL_RE, "email"), (_PHONE_RE, "phone")):
        if rx.search(out):
            kinds.append(label)
            out = rx.sub(f"[REDACTED_{label.upper()}]", out)
    return out, kinds


def detect_injection(text: str) -> bool:
    return bool(_INJECTION_RE.search(text))


def violates_commitments(text: str, extra: list[str] | None = None) -> list[str]:
    low = text.lower()
    return [p for p in FORBIDDEN_COMMITMENTS + list(extra or []) if p.lower() in low]


def content_words(text: str) -> list[str]:
    """Lower-cased English words (len>2, not stopwords) + CJK character bigrams."""
    low = text.lower()
    words = [w for w in re.findall(r"[a-z0-9][a-z0-9'-]+", low) if len(w) > 2 and w not in _STOP]
    for run in re.findall(r"[一-鿿]+", text):
        words += [run[i:i + 2] for i in range(len(run) - 1)] or [run]
    return words
