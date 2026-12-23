# 12 Scoring & ROI Model (v0, Not Calibrated)

## Gates (Gate Before Scoring)

If any condition holds, score = 0 (excluded from ranking): already assigned/settled, inactive repo, no payment evidence, confirmed country ineligibility, or NDA prohibits AI use without authorization.

## Weights (0–100)

| Factor | Weight |
|---|---:|
| Payment Confidence | 20 |
| Technical Fit | 15 |
| Effective Hourly Rate (estimated using median effort) | 15 |
| AI Leverage | 10 |
| Acceptance Clarity | 8 |
| Client/Maintainer Activity | 8 |
| Competition | 6 |
| Country Eligibility + Payment Availability | 8 |
| Platform Risk | 5 |
| Reuse / Productization Potential | 5 |

Rules: Reward is not scored separately; it enters through Effective Hourly Rate only. **When Payment Confidence=Low, the total score is capped at 40.** UNKNOWN factors receive 0 points and are labeled insufficient data; do not fabricate values. Initial weights are design assumptions requiring calibration against 30-day results.

## ROI

```
Expected Net / Human Hour = (P_accept × P_pay × Reward − AI_cost − platform_fee − payment_fee − infra) / Human_hours
```

P_accept and P_pay currently have **no data → UNKNOWN**. Record actual conversion rates during the experiment before assigning values. Until then, report only the upper-bound hourly rate assuming P=1, explicitly marked as an upper bound.

## Example (Illustrative, Not Data)

Reward $5,000, Payment Confidence=Low, 200 hours → cap at ≤40, with a low Effective Rate → ranks near the bottom.
