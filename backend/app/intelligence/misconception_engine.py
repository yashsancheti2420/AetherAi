from __future__ import annotations

from typing import Any


def classify_error(
    prompt: str,
    student_answer: str,
    answer_key: str,
    concept_name: str,
    wrong_option_tag: str | None = None,
    prerequisite_mastery: float = 0.7,
) -> dict[str, Any]:
    """Evidence-based misconception autopsy hypothesis generator."""
    ans = (student_answer or "").strip()
    key = (answer_key or "").strip()

    if len(ans) == 0:
        return {
            "error_category": "insufficient",
            "hypothesis": f"No answer was submitted for {concept_name}; insufficient evidence to diagnose a conceptual gap.",
            "confidence": 0.95,
            "recommended_action": "Attempt a guided hint before recording a misconception.",
        }

    if wrong_option_tag:
        return {
            "error_category": "conceptual",
            "hypothesis": wrong_option_tag,
            "confidence": 0.78,
            "recommended_action": f"Test the underlying assumption behind {concept_name} with a contrasting example.",
        }

    # Numeric near-miss check (calculation error)
    try:
        a_num = float(ans.replace("%", "").strip())
        k_num = float(key.replace("%", "").strip())
        if k_num != 0 and abs(a_num - k_num) / abs(k_num) <= 0.25:
            return {
                "error_category": "calculation",
                "hypothesis": f"Your value ({ans}) is close to the expected result ({key}), suggesting an arithmetic or sign slip rather than missing intuition.",
                "confidence": 0.74,
                "recommended_action": "Verify each intermediate substitution step carefully.",
            }
    except ValueError:
        pass

    lower_prompt = prompt.lower()
    if any(k in lower_prompt for k in ("code", "linked list", "pointer", "implement", "function", "loop", "recursion")):
        return {
            "error_category": "implementation",
            "hypothesis": f"The response suggests a gap translating {concept_name} logic into step-by-step code or reference updates.",
            "confidence": 0.72,
            "recommended_action": "Trace the state of each variable line by line on a 3-node example.",
        }

    if prerequisite_mastery < 0.45:
        return {
            "error_category": "conceptual",
            "hypothesis": f"Low prerequisite readiness ({round(prerequisite_mastery * 100)}%) may be cascading into {concept_name}.",
            "confidence": 0.81,
            "recommended_action": "Pause and run a 2-question diagnostic on the prerequisite concept first.",
        }

    if len(ans) < 12 and len(key) > 18:
        return {
            "error_category": "insufficient",
            "hypothesis": f"The answer is too brief to demonstrate complete reasoning for {concept_name}.",
            "confidence": 0.68,
            "recommended_action": "Explain why the rule holds in 1–2 sentences and retry.",
        }

    return {
        "error_category": "careless",
        "hypothesis": f"Possible misread of the prompt or boundary condition in {concept_name}. A follow-up check will confirm whether this is conceptual.",
        "confidence": 0.56,
        "recommended_action": "Compare your reasoning side by side with the reference solution.",
    }
