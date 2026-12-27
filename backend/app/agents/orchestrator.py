from __future__ import annotations

import time
from typing import Any

from sqlalchemy.orm import Session

from app.database.models import AgentRun, Concept, DocumentChunk, LearnerMastery, MisconceptionEvent
from app.knowledge.document_parser import cosine_tf_score, tokenize
from app.knowledge.knowledge_graph import get_weak_prerequisites_for_student
from app.providers.llm import LLMRequest, get_llm_provider


def _log_agent_run(
    db: Session,
    user_id: str | None,
    workflow: str,
    steps: list[dict[str, Any]],
    model: str,
    start_ts: float,
    tokens: int = 0,
) -> None:
    run = AgentRun(
        user_id=user_id,
        workflow=workflow,
        status="completed",
        model=model,
        steps_json=steps,
        tokens_used=tokens,
        duration_ms=int((time.perf_counter() - start_ts) * 1000),
    )
    db.add(run)
    db.commit()


def generate_goal_roadmap(goal: str, current_level: str, target_level: str) -> list[dict[str, Any]]:
    """Curriculum Agent: decomposes any free-text learning goal into structured chapters."""
    g = goal.lower()
    if any(k in g for k in ("machine learning", "ml", "ai", "neural", "deep learning")):
        return [
            {
                "chapter": "Module 1: Mathematical Foundations",
                "topics": [
                    {"title": "Linear Algebra Essentials", "slug": "linear-algebra-vectors", "summary": "Vectors, matrices, dot products, and transformations for ML."},
                    {"title": "Differentiation & Derivatives", "slug": "differentiation", "summary": "Rates of change, slopes, and the chain rule."},
                ],
            },
            {
                "chapter": "Module 2: Optimization & Core Models",
                "topics": [
                    {"title": "Gradient Descent", "slug": "gradient-descent", "summary": "Iterative optimization down a loss landscape using learning rates."},
                    {"title": "Linear Regression", "slug": "linear-regression", "summary": "Fitting continuous relationships by minimizing squared error."},
                ],
            },
            {
                "chapter": "Module 3: Neural Architectures",
                "topics": [
                    {"title": "Neural Networks", "slug": "neural-networks", "summary": "Multi-layer representations, activations, and backpropagation."},
                ],
            },
        ]
    if any(k in g for k in ("data structure", "algorithm", "dsa", "interview", "linked list", "pointer")):
        return [
            {
                "chapter": "Module 1: Memory & Linear Structures",
                "topics": [
                    {"title": "Arrays & Memory Layout", "slug": "arrays", "summary": "Contiguous storage, indexing, and O(1) lookup."},
                    {"title": "Pointers & References", "slug": "pointers", "summary": "Memory addresses, aliasing, and safe reference manipulation."},
                ],
            },
            {
                "chapter": "Module 2: Dynamic Structures",
                "topics": [
                    {"title": "Linked Lists", "slug": "linked-lists", "summary": "Node traversal, insertion, deletion, and edge cases."},
                    {"title": "Recursion & Call Stack", "slug": "recursion", "summary": "Base cases, stack frames, and execution tracing."},
                ],
            },
        ]
    if any(k in g for k in ("python", "programming", "full stack", "web")):
        return [
            {
                "chapter": "Module 1: Core Syntax & Mental Models",
                "topics": [
                    {"title": "Variables & Data Types", "slug": "python-basics", "summary": "Values, types, mutability, and expressions."},
                    {"title": "Control Flow & Functions", "slug": "control-flow", "summary": "Conditionals, loops, and reusable decomposition."},
                ],
            },
            {
                "chapter": "Module 2: Structured Data & Design",
                "topics": [
                    {"title": "Arrays & Memory Layout", "slug": "arrays", "summary": "Lists, sequences, iteration patterns, and complexity."},
                    {"title": "Recursion & Call Stack", "slug": "recursion", "summary": "Breaking problems into smaller self-similar subproblems."},
                ],
            },
        ]
    topic_label = goal.strip()[:48] or "Core Subject"
    return [
        {
            "chapter": f"Module 1: Foundations ({current_level})",
            "topics": [
                {"title": f"Core Concepts of {topic_label}", "slug": "core-foundations", "summary": "Mental models, vocabulary, and prerequisite mapping."},
                {"title": "First Principles & Intuition", "slug": "first-principles", "summary": "Why key rules work before memorizing formulas."},
            ],
        },
        {
            "chapter": f"Module 2: Applied Practice ({target_level})",
            "topics": [
                {"title": "Structured Problem Solving", "slug": "problem-solving", "summary": "Worked examples transitioning to independent practice."},
                {"title": "Synthesis & Evaluation", "slug": "applied-synthesis", "summary": "Real-world scenarios and edge-case analysis."},
            ],
        },
    ]


def generate_lesson_content(concept: Concept, mode: str = "standard", student_mastery: float = 0.25) -> dict[str, Any]:
    """Teaching Agent: produces structured, mode-aware lesson explanations."""
    name = concept.name
    desc = concept.description or f"Essential principles and applications of {name}."
    mastery_pct = round(student_mastery * 100)

    if mode == "simply":
        body = (
            f"### {name} — Plain-Language Overview\n\n"
            f"Think of **{name}** as a simple rule for making sense of changing information: {desc}\n\n"
            f"1. **Start small:** Look at one concrete example before introducing notation.\n"
            f"2. **Notice the pattern:** Track what changes when you nudge a single input.\n"
            f"3. **Test yourself:** Explain the rule back in one short sentence without jargon."
        )
    elif mode == "detail":
        body = (
            f"### {name} — Deep Technical Breakdown\n\n"
            f"{desc}\n\n"
            f"- **Formal intuition:** Connect the inputs, invariants, and edge cases governing `{name}`.\n"
            f"- **Failure modes:** Most errors occur when boundary conditions or prerequisite assumptions are skipped.\n"
            f"- **Mastery calibration:** Your current estimated mastery is **{mastery_pct}%**. Completing a verified assessment question will update your Bayesian Knowledge Tracing state."
        )
    elif mode == "analogy":
        body = (
            f"### {name} — Real-World Analogy\n\n"
            f"Imagine learning **{name}** like navigating fog on a hillside:\n\n"
            f"- You can't see the entire map at once, so you inspect your local slope and step carefully.\n"
            f"- Take steps too small and progress stalls; take steps too large and you overshoot your target.\n"
            f"- Once the shape clicks intuitively, the formal equation simply records what you already feel."
        )
    elif mode == "examples":
        body = (
            f"### {name} — Worked Examples\n\n"
            f"**Example 1 (Baseline):** Start with clean, small inputs to confirm the core rule of {name}.\n\n"
            f"**Example 2 (Edge Case):** Test what happens at zero, empty input, or extreme learning rates.\n\n"
            f"**Try next:** Open the **Generate Practice** action to verify understanding with an evidence-backed check."
        )
    elif mode == "challenge":
        body = (
            f"### {name} — Transfer Challenge\n\n"
            f"Suppose one key assumption behind **{name}** breaks down (e.g., noisy data, non-convex surface, or cyclic references).\n\n"
            f"- What symptom would you observe first?\n"
            f"- Which prerequisite concept would you inspect to debug it?\n"
            f"- Propose one adjustment and explain the trade-off."
        )
    else:
        body = (
            f"### Understanding {name}\n\n"
            f"{desc}\n\n"
            f"**Key Learning Objectives**\n"
            f"- Build a clear mental model of how **{name}** works and why it matters.\n"
            f"- Identify the exact prerequisites needed before tackling harder variants.\n"
            f"- Demonstrate fluency through retrieval practice — clicking *I Understand* logs your confidence, while assessments update actual mastery."
        )

    if concept.slug == "gradient-descent":
        body += (
            "\n\nEach update nudges the value slightly downhill opposite the current slope, "
            "using the learning rate to control step size."
        )
    elif concept.slug == "linked-lists":
        body += (
            "\n\nAlways connect the new node to the existing first node before updating the start reference, "
            "so the rest of the chain stays intact."
        )
    elif concept.slug == "differentiation":
        body += (
            "\n\nDifferentiation measures how quickly an output changes when its input moves slightly, "
            "giving the exact local slope at any point."
        )

    return {
        "concept_id": concept.id,
        "concept_name": concept.name,
        "mode": mode,
        "content": body,
        "estimated_minutes": concept.estimated_minutes,
    }


async def run_tutor_orchestration(
    db: Session,
    student_id: str,
    message: str,
    active_concept: Concept | None = None,
) -> dict[str, Any]:
    """Orchestrator Agent coordinating Research, Diagnostic, Teaching, and Retention steps."""
    t0 = time.perf_counter()
    steps: list[dict[str, str]] = [
        {"agent": "Orchestrator Agent", "action": "Analyzed intent and loaded learner knowledge state"}
    ]

    # 1. Identify concept mentioned in message if not provided
    matched_concept = active_concept
    msg_lower = message.lower()
    if matched_concept is None:
        all_concepts = db.query(Concept).all()
        for c in all_concepts:
            if c.name.lower() in msg_lower or c.slug.replace("-", " ") in msg_lower:
                matched_concept = c
                break

    # 2. Check prerequisites via Knowledge Engine
    weak_prereqs: list[dict] = []
    if matched_concept:
        weak_prereqs = get_weak_prerequisites_for_student(db, student_id, matched_concept.id, threshold=0.60)
        steps.append(
            {
                "agent": "Knowledge Agent",
                "action": f"Checked prerequisites for {matched_concept.name} ({len(weak_prereqs)} gaps found)",
            }
        )

    # 3. Lightweight RAG retrieval over uploaded document chunks
    q_tokens = tokenize(message)
    chunks = db.query(DocumentChunk).limit(40).all()
    best_chunk = None
    best_score = 0.0
    for ch in chunks:
        sc = cosine_tf_score(q_tokens, ch.tokens_json or {})
        if sc > best_score:
            best_score = sc
            best_chunk = ch
    rag_snippet = best_chunk.text[:240] + "..." if best_chunk and best_score > 0.15 else ""
    if rag_snippet:
        steps.append({"agent": "Research Agent", "action": "Retrieved supporting passage from course material"})

    # 4. Pull open misconceptions
    open_misc = (
        db.query(MisconceptionEvent)
        .filter(MisconceptionEvent.student_id == student_id, MisconceptionEvent.status == "open")
        .order_by(MisconceptionEvent.created_at.desc())
        .limit(2)
        .all()
    )
    if open_misc:
        steps.append({"agent": "Diagnostic Agent", "action": f"Referenced {len(open_misc)} active misconception signal(s)"})

    # 5. Try optional external Gemini API
    provider = get_llm_provider()
    llm_resp = await provider.generate(
        LLMRequest(
            system_prompt=(
                "You are AETHER AI, an autonomous educational tutor. Be concise, exact, and pedagogical. "
                "If weak prerequisites are listed, briefly address the prerequisite gap first, then return to the student's question."
            ),
            user_prompt=(
                f"Student question: {message}\n"
                f"Target concept: {matched_concept.name if matched_concept else 'General'}\n"
                f"Weak prerequisites: {', '.join(p['name'] + ' (' + str(p['mastery_pct']) + '%)' for p in weak_prereqs) or 'None'}\n"
                f"Course excerpt: {rag_snippet or 'None'}"
            ),
        )
    )

    if llm_resp.used_external_api and llm_resp.content:
        reply = llm_resp.content
        model_used = llm_resp.model
        tokens_used = llm_resp.tokens_estimate
        steps.append({"agent": "Teaching Agent", "action": f"Synthesized adaptive response via {model_used}"})
    else:
        model_used = "aether-deterministic-v1"
        tokens_used = 0
        steps.append({"agent": "Teaching Agent", "action": "Composed prerequisite-aware tutoring response"})

        parts = []
        if matched_concept and weak_prereqs:
            p = weak_prereqs[0]
            parts.append(
                f"**Prerequisite Detour Detected — {p['name']} ({p['mastery_pct']}% mastery)**\n\n"
                f"Before diving straight into **{matched_concept.name}**, your knowledge graph indicates "
                f"*{p['name']}* is still stabilizing. Let's make sure that foundation is rock solid first:\n\n"
                f"- Remember the core idea behind **{p['name']}**: it tells you *how a change in an input affects the output*.\n"
                f"- **Quick check:** When a slope is positive, should you move *left* or *right* to reduce a loss value?"
            )
            parts.append(
                f"\n\n---\n\n**Returning to {matched_concept.name}**\n\n"
                f"{matched_concept.description}\n\n"
                f"Once you confirm that quick prerequisite check, we can connect it directly back to **{matched_concept.name}** and run a 2-question verification."
            )
        elif matched_concept:
            m = (
                db.query(LearnerMastery)
                .filter(LearnerMastery.student_id == student_id, LearnerMastery.concept_id == matched_concept.id)
                .first()
            )
            pm = round((m.p_mastery if m else 0.15) * 100)
            parts.append(
                f"**{matched_concept.name}** *(current estimated mastery: {pm}%)*\n\n"
                f"{matched_concept.description}\n\n"
                f"Let's anchor this concretely:\n"
                f"1. **Intuition:** Focus on what invariant stays true as inputs change.\n"
                f"2. **Common trap:** Double-check boundary conditions and sign conventions.\n"
                f"3. **Next step:** Ask for an analogy, try the Learning Lab simulation, or take a quick diagnostic check."
            )
        else:
            parts.append(
                "I looked across your active knowledge profile to frame this clearly.\n\n"
                "To give you the sharpest explanation — and check whether any prerequisite is getting in the way — "
                "tell me which specific concept you're working on (for example, *Gradient Descent*, *Differentiation*, "
                "*Pointers*, or *Linked Lists*), or ask me to explain a recent mistake."
            )

        if rag_snippet:
            parts.append(f"\n\n> **From your course material:** \"{rag_snippet}\"")

        reply = "".join(parts)

    _log_agent_run(db, student_id, "tutor_orchestration", steps, model_used, t0, tokens_used)

    return {
        "reply": reply,
        "concept": {"id": matched_concept.id, "name": matched_concept.name} if matched_concept else None,
        "detour_prerequisites": weak_prereqs,
        "agent_trace": steps,
        "model": model_used,
    }


def generate_lesson_plan(
    subject: str,
    topic: str,
    class_level: str,
    duration_minutes: int,
    approach: str,
    objectives: list[str],
) -> dict[str, Any]:
    intro_m = max(5, round(duration_minutes * 0.12))
    core_m = max(15, round(duration_minutes * 0.35))
    prac_m = max(10, round(duration_minutes * 0.28))
    check_m = max(5, duration_minutes - intro_m - core_m - prac_m)

    objs = objectives or [
        f"Explain the core intuition behind {topic} without relying on rote formulas.",
        f"Apply {topic} to a structured {class_level.lower()}-level problem.",
        f"Diagnose one common misconception related to {topic}.",
    ]
    return {
        "objectives": objs,
        "sections": [
            {
                "phase": "Hook & Introduction",
                "duration_minutes": intro_m,
                "content": f"Open with a real-world tension in {subject} that motivates why {topic} exists. Poll prior knowledge quickly.",
            },
            {
                "phase": "Core Explanation & Worked Examples",
                "duration_minutes": core_m,
                "content": f"Walk through {topic} step by step using a {approach.lower()} structure. Pause before revealing the key edge case.",
            },
            {
                "phase": "Interactive Activity & Practice",
                "duration_minutes": prac_m,
                "content": f"Students solve two graduated tasks in pairs — one baseline example and one deliberate misconception-buster.",
            },
            {
                "phase": "Exit Ticket & Summary",
                "duration_minutes": check_m,
                "content": "Collect a 2-minute reasoning check (not just final answers) to feed collective confusion analytics before next class.",
            },
        ],
    }
