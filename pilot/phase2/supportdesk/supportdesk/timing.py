"""U2 timed human-in-the-loop session (replaces the stopwatch in 17_DEVELOPMENT_READINESS_GATE.md).

Every pending/escalated item is assigned to one arm, alternating over a stable order:
  - manual   : you see ONLY the (redacted) request and write the reply yourself  -> baseline
  - assisted : you see the request + the system's draft / escalation reasons and
               approve, edit (rewrite), or reject it                             -> with the tool
Seconds are measured from the moment an item is shown until you submit.
Because each email is handled in exactly one arm, the draft never contaminates the baseline.

Only metadata is logged (key, arm, action, seconds, reply length) -- never the reply text --
so the same tool can later be used with real data without copying message content into a log.
"""
from __future__ import annotations

import csv
import statistics
import time
from pathlib import Path
from typing import Callable

FIELDS = ["idem_key", "arm", "status_before", "action", "seconds", "reply_chars", "logged_at"]
END = "."  # a line containing only "." ends a multi-line reply


def assign_arms(keys: list[str]) -> dict[str, str]:
    """Alternate arms over a stable (hash-sorted) order -> balanced and reproducible."""
    return {k: ("assisted" if i % 2 == 0 else "manual") for i, k in enumerate(sorted(keys))}


def _read_multiline(input_fn: Callable[[str], str], prompt: str) -> str:
    print(prompt + f"  (輸入完成後，單獨一行輸入 '{END}' 結束)")
    lines = []
    while True:
        line = input_fn("")
        if line.strip() == END:
            return "\n".join(lines)
        lines.append(line)


def logged_keys(log_path: Path) -> set[str]:
    if not log_path.exists():
        return set()
    with log_path.open(encoding="utf-8", newline="") as f:
        return {row["idem_key"] for row in csv.DictReader(f)}


def run_session(pipe, approver: str, log_path: Path,
                input_fn: Callable[[str], str] = input,
                clock: Callable[[], float] = time.perf_counter,
                limit: int | None = None) -> int:
    items = pipe.store.pending()
    arms = assign_arms([it["idem_key"] for it in items])
    done = logged_keys(log_path)
    todo = [it for it in sorted(items, key=lambda x: x["idem_key"]) if it["idem_key"] not in done]
    if limit is not None:
        todo = todo[:limit]
    new_file = not log_path.exists()
    log_path.parent.mkdir(parents=True, exist_ok=True)
    handled = 0
    with log_path.open("a", encoding="utf-8", newline="") as f:
        w = csv.DictWriter(f, fieldnames=FIELDS)
        if new_file:
            w.writeheader()
        for n, it in enumerate(todo, 1):
            key, arm, status = it["idem_key"], arms[it["idem_key"]], it["status"]
            subject, body = pipe.store.get_request_text(key)
            print("\n" + "=" * 70)
            print(f"[{n}/{len(todo)}] arm={arm}  key={key}")
            print(f"主旨: {subject}\n內文:\n{body}")
            start = clock()
            reply = ""
            if arm == "manual":
                reply = _read_multiline(input_fn, "\n請自己寫回覆（或判斷需轉交，寫下轉交原因）：")
                action = "manual_reply"
                pipe.reject(key, approver, "timing:manual_baseline")
            elif status == "escalated":
                print(f"\n系統判定需人工處理，原因：{', '.join(it['escalation_reasons'])}")
                reply = _read_multiline(input_fn, "請自己寫回覆：")
                action = "escalated_reply"
                pipe.reject(key, approver, "timing:escalated_human_reply")
            else:
                print(f"\n系統草稿（旗標：{', '.join(it.get('flags', [])) or '無'}）：\n{it['draft_reply']}")
                choice = ""
                while choice not in {"a", "e", "r"}:
                    choice = input_fn("[a] 核准送出  [e] 改寫  [r] 退回 > ").strip().lower()
                if choice == "a":
                    pipe.approve(key, approver); action = "approved"
                elif choice == "e":
                    reply = _read_multiline(input_fn, "請輸入改寫後的回覆：")
                    action = "edited"; pipe.reject(key, approver, "timing:human_rewrote")
                else:
                    reply = input_fn("退回原因 > ")
                    action = "rejected"; pipe.reject(key, approver, "timing:" + reply[:80])
                    reply = ""
            seconds = round(clock() - start, 1)
            w.writerow({"idem_key": key, "arm": arm, "status_before": status, "action": action,
                        "seconds": seconds, "reply_chars": len(reply),
                        "logged_at": time.strftime("%Y-%m-%dT%H:%M:%S")})
            f.flush()
            handled += 1
            print(f"-> {action}，{seconds} 秒（已記錄）")
    return handled


def report(log_path: Path) -> dict:
    with log_path.open(encoding="utf-8", newline="") as f:
        rows = list(csv.DictReader(f))
    out: dict = {"n_total": len(rows), "arms": {}, "assisted_actions": {}}
    for arm in ("manual", "assisted"):
        secs = [float(r["seconds"]) for r in rows if r["arm"] == arm]
        if secs:
            out["arms"][arm] = {"n": len(secs), "median_sec": round(statistics.median(secs), 1),
                                "mean_sec": round(statistics.mean(secs), 1),
                                "total_min": round(sum(secs) / 60, 1)}
    for r in rows:
        if r["arm"] == "assisted":
            out["assisted_actions"][r["action"]] = out["assisted_actions"].get(r["action"], 0) + 1
    m, a = out["arms"].get("manual"), out["arms"].get("assisted")
    if m and a and m["median_sec"] > 0:
        out["assisted_over_manual_median"] = round(a["median_sec"] / m["median_sec"], 2)
    out["caveat"] = ("One person, one session, synthetic emails, small n. A ratio here is a first "
                     "measurement for this run only, not a general automation rate.")
    return out
