from __future__ import annotations

"""Bayesian Knowledge Tracing (BKT) mastery engine.

Deterministic, evidence-based mastery updates. Self-reported "I Understand"
clicks are intentionally stored separately and NEVER promote mastery status.
"""


def bkt_update(
    p_mastery: float,
    correct: bool,
    p_learn: float = 0.18,
    p_slip: float = 0.12,
    p_guess: float = 0.22,
) -> float:
    """Apply one Bayesian Knowledge Tracing observation + learning transition."""
    p_l = max(0.01, min(0.99, p_mastery))
    if correct:
        num = p_l * (1.0 - p_slip)
        den = num + (1.0 - p_l) * p_guess
    else:
        num = p_l * p_slip
        den = num + (1.0 - p_l) * (1.0 - p_guess)
    posterior = num / den if den > 1e-9 else p_l
    updated = posterior + (1.0 - posterior) * p_learn
    return round(max(0.02, min(0.99, updated)), 4)


def classify_status(p_mastery: float, evidence_count: int) -> str:
    """Map BKT posterior + evidence count to UI status token."""
    if evidence_count == 0 and p_mastery <= 0.18:
        return "not_started"
    if p_mastery >= 0.80 and evidence_count >= 2:
        return "mastered"
    if p_mastery < 0.45 and evidence_count >= 1:
        return "needs_work"
    return "in_progress"
