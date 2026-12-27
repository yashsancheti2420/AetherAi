from __future__ import annotations

import math
from datetime import datetime, timedelta, timezone


def estimate_recall_probability(days_since_practice: float, stability_days: float) -> float:
    """Exponential forgetting curve R(t) = exp(-t / S)."""
    s = max(0.5, stability_days)
    t = max(0.0, days_since_practice)
    return round(max(0.05, min(0.99, math.exp(-t / s))), 4)


def next_revision_schedule(
    current_interval_days: float,
    ease_factor: float,
    repetitions: int,
    quality_score: float,  # 0.0 to 1.0
) -> dict[str, float | int | datetime | str]:
    """Performance-adaptive SM-2 inspired spaced repetition scheduler."""
    q = max(0.0, min(1.0, quality_score))
    q5 = round(q * 5.0)
    new_ease = max(1.3, min(3.2, ease_factor + (0.1 - (5 - q5) * (0.08 + (5 - q5) * 0.02))))

    if q < 0.55:
        new_reps = 0
        new_interval = 1.0
        status = "due"
    else:
        new_reps = repetitions + 1
        if new_reps == 1:
            new_interval = 1.5
        elif new_reps == 2:
            new_interval = 4.0
        else:
            new_interval = round(max(2.0, current_interval_days * new_ease), 1)
        status = "scheduled"

    stability_days = round(max(1.5, new_interval * 1.45), 2)
    due_at = datetime.now(timezone.utc) + timedelta(days=new_interval)
    return {
        "interval_days": new_interval,
        "ease_factor": round(new_ease, 3),
        "repetitions": new_reps,
        "stability_days": stability_days,
        "due_at": due_at,
        "status": status,
        "recall_probability": estimate_recall_probability(0.25, stability_days),
    }


def build_forgetting_curve(stability_days: float, horizon_days: int = 21) -> list[dict[str, float | int]]:
    return [
        {"day": d, "recall": round(estimate_recall_probability(float(d), stability_days) * 100, 1)}
        for d in range(0, horizon_days + 1, 2)
    ]
