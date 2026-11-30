"""Score the 5 directions with the PRE-REGISTERED rubric (00_SCORING_RUBRIC.md) + weight sensitivity.
Scores and their evidence are in SCORES below; every score is justified in 05_DIRECTION_SCORING.md.
Run: python research/phase3_product/tools/score_directions.py
"""
import itertools
import json

WEIGHTS = {"C1": 15, "C2": 10, "C3": 10, "C4": 15, "C5": 5, "C6": 10, "C7": 10, "C8": 10, "C9": 10, "C10": 5}

# Each direction is scored in its BEST evidence-supported variant (stated in 05).
SCORES = {
    "D1 AI Support Automation":            {"C1": 3, "C2": 3, "C3": 1, "C4": 1, "C5": 3, "C6": 2, "C7": 2, "C8": 2, "C9": 2, "C10": 1},
    "D2 AI Support Quality Assessment":    {"C1": 2, "C2": 3, "C3": 2, "C4": 2, "C5": 4, "C6": 3, "C7": 4, "C8": 4, "C9": 2, "C10": 3},
    "D3 AI Workflow Regression Testing":   {"C1": 2, "C2": 3, "C3": 1, "C4": 2, "C5": 5, "C6": 4, "C7": 5, "C8": 5, "C9": 3, "C10": 5},
    "D4 MarTech (CRM/ESP audit)":          {"C1": 4, "C2": 3, "C3": 3, "C4": 3, "C5": 3, "C6": 3, "C7": 5, "C8": 5, "C9": 4, "C10": 3},
    "D5 Document Automation (TW e-invoice)": {"C1": 2, "C2": 3, "C3": 3, "C4": 3, "C5": 4, "C6": 4, "C7": 4, "C8": 4, "C9": 2, "C10": 4},
}


def total(scores, weights):
    return sum(scores[c] * w for c, w in weights.items()) / 5 * 100 / sum(weights.values())


def main():
    base = {d: round(total(s, WEIGHTS), 1) for d, s in SCORES.items()}
    ranking = sorted(base, key=base.get, reverse=True)
    # Sensitivity: every weight independently at 0.5x / 1x / 1.5x -> 3^10 = 59,049 combinations.
    keys = list(WEIGHTS)
    top1 = {d: 0 for d in SCORES}
    top2_sets: dict[tuple, int] = {}
    in_top2 = {d: 0 for d in SCORES}
    n = 0
    for mult in itertools.product((0.5, 1.0, 1.5), repeat=len(keys)):
        w = {k: WEIGHTS[k] * m for k, m in zip(keys, mult)}
        r = sorted(SCORES, key=lambda d: total(SCORES[d], w), reverse=True)
        top1[r[0]] += 1
        for d in r[:2]:
            in_top2[d] += 1
        top2_sets[tuple(sorted(r[:2]))] = top2_sets.get(tuple(sorted(r[:2])), 0) + 1
        n += 1
    out = {
        "weighted_score_0_100": base, "ranking": ranking,
        "sensitivity_combinations": n,
        "share_rank1": {d: round(v / n, 3) for d, v in top1.items()},
        "share_in_top2": {d: round(v / n, 3) for d, v in in_top2.items()},
        "most_common_top2": sorted(((round(v / n, 3), list(k)) for k, v in top2_sets.items()), reverse=True)[:4],
    }
    print(json.dumps(out, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
