from __future__ import annotations

import math
import random
from typing import Any


def run_monte_carlo_simulation(
    concepts: list[dict[str, Any]],  # [{name, mastery, difficulty, subject}]
    daily_hours: float = 2.0,
    horizon_days: int = 30,
    target_mastery: float = 0.80,
    trials: int = 200,
    seed: int = 42,
) -> dict[str, Any]:
    """Probabilistic Academic Digital Twin trajectory simulator.

    All outputs are explicitly labeled as estimates, never guaranteed outcomes.
    """
    rng = random.Random(seed + int(daily_hours * 100) + horizon_days)
    if not concepts:
        concepts = [{"name": "Core Foundations", "mastery": 0.35, "difficulty": 0.5, "subject": "General"}]

    study_hours = max(0.25, min(10.0, daily_hours))
    days = max(7, min(180, horizon_days))
    sample_days = sorted({0, max(1, days // 6), max(2, days // 3), max(3, days // 2), max(4, (2 * days) // 3), max(5, (5 * days) // 6), days})

    # Per-day series accumulators
    avg_by_day: dict[int, list[float]] = {d: [] for d in sample_days}
    concept_finals: dict[str, list[float]] = {c["name"]: [] for c in concepts}
    readiness_hits = 0
    total_revision_sessions = 0

    for _ in range(trials):
        states = [max(0.05, min(0.98, float(c["mastery"]))) for c in concepts]
        revisions = 0

        for day in range(days + 1):
            if day in avg_by_day:
                avg_by_day[day].append(sum(states) / len(states))
            if day == days:
                break

            # Distribute daily study budget toward lowest-mastery concepts
            budget = study_hours * rng.uniform(0.82, 1.16)
            focus_indices = sorted(range(len(states)), key=lambda i: states[i])[: max(1, min(3, len(states)))]
            per_focus = budget / len(focus_indices)

            for i in range(len(states)):
                diff = float(concepts[i].get("difficulty", 0.5))
                if i in focus_indices:
                    learning_rate = 0.085 * (1.25 - 0.55 * diff) * math.sqrt(per_focus)
                    noise = rng.gauss(0.0, 0.018)
                    states[i] = max(0.05, min(0.99, states[i] + (1.0 - states[i]) * learning_rate + noise))
                    if day > 0 and day % 5 == 0 and states[i] > 0.45:
                        revisions += 1
                else:
                    # Mild forgetting drift without revision
                    decay = 0.008 * (0.7 + diff) * rng.uniform(0.6, 1.4)
                    states[i] = max(0.05, states[i] - decay)

        total_revision_sessions += revisions
        final_avg = sum(states) / len(states)
        if final_avg >= target_mastery:
            readiness_hits += 1
        for i, c in enumerate(concepts):
            concept_finals[c["name"]].append(states[i])

    def percentile(vals: list[float], p: float) -> float:
        s = sorted(vals)
        idx = max(0, min(len(s) - 1, int(round(p * (len(s) - 1)))))
        return round(s[idx] * 100, 1)

    timeline = []
    for d in sample_days:
        vals = avg_by_day[d]
        timeline.append(
            {
                "day": d,
                "label": f"Day {d}",
                "median": percentile(vals, 0.50),
                "low": percentile(vals, 0.15),
                "high": percentile(vals, 0.85),
            }
        )

    concept_projections = []
    likely_bottlenecks = []
    for c in concepts:
        vals = concept_finals[c["name"]]
        med = percentile(vals, 0.50)
        start = round(float(c["mastery"]) * 100, 1)
        row = {
            "name": c["name"],
            "subject": c.get("subject", "General"),
            "current": start,
            "projected_median": med,
            "projected_low": percentile(vals, 0.15),
            "projected_high": percentile(vals, 0.85),
            "delta": round(med - start, 1),
        }
        concept_projections.append(row)
        if med < target_mastery * 100:
            likely_bottlenecks.append(c["name"])

    concept_projections.sort(key=lambda r: r["projected_median"])

    return {
        "disclaimer": "Probabilistic estimate based on your current progress — not a guaranteed academic outcome.",
        "trials": trials,
        "inputs": {
            "daily_hours": study_hours,
            "horizon_days": days,
            "target_mastery_pct": round(target_mastery * 100, 1),
        },
        "summary": {
            "current_mastery_pct": timeline[0]["median"],
            "projected_mastery_pct": timeline[-1]["median"],
            "readiness_probability_pct": round((readiness_hits / trials) * 100, 1),
            "estimated_revision_sessions": round(total_revision_sessions / trials),
            "likely_bottlenecks": likely_bottlenecks[:4],
        },
        "timeline": timeline,
        "concepts": concept_projections,
    }
