from __future__ import annotations

import re
from datetime import datetime, timedelta, timezone
from typing import Any

from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.agents.orchestrator import generate_goal_roadmap, generate_lesson_content, run_tutor_orchestration
from app.database.database import get_db
from app.database.models import (
    Assessment,
    Assignment,
    Attempt,
    Classroom,
    Concept,
    Curriculum,
    Enrollment,
    KnowledgeEdge,
    LearnerMastery,
    LearningPath,
    MasteryHistory,
    MisconceptionEvent,
    Notification,
    Question,
    Response,
    RevisionItem,
    Simulation,
    StudentProfile,
    Submission,
    TutorMessage,
    TutorThread,
    User,
)
from app.intelligence.digital_twin import run_monte_carlo_simulation
from app.intelligence.mastery_engine import bkt_update, classify_status
from app.intelligence.misconception_engine import classify_error
from app.intelligence.retention_engine import build_forgetting_curve, estimate_recall_probability, next_revision_schedule
from app.knowledge.document_parser import extract_topics_from_text
from app.knowledge.knowledge_graph import get_prerequisites, get_weak_prerequisites_for_student
from app.security.auth import get_current_user, require_role

router = APIRouter(prefix="/student", tags=["student"])


def _now() -> datetime:
    return datetime.now(timezone.utc)


def _mastery_map(db: Session, student_id: str) -> dict[str, LearnerMastery]:
    rows = db.query(LearnerMastery).filter(LearnerMastery.student_id == student_id).all()
    return {r.concept_id: r for r in rows}


def _ensure_mastery(db: Session, student_id: str, concept_id: str) -> LearnerMastery:
    m = db.query(LearnerMastery).filter(LearnerMastery.student_id == student_id, LearnerMastery.concept_id == concept_id).first()
    if not m:
        m = LearnerMastery(student_id=student_id, concept_id=concept_id, p_mastery=0.15, evidence_count=0, status="not_started")
        db.add(m)
        db.flush()
    return m


# ---------- Dashboard ----------
@router.get("/dashboard")
def get_dashboard(user: User = Depends(require_role("student", "admin")), db: Session = Depends(get_db)):
    sp = db.query(StudentProfile).filter(StudentProfile.user_id == user.id).first()
    paths = db.query(LearningPath).filter(LearningPath.student_id == user.id, LearningPath.status != "archived").order_by(LearningPath.last_accessed_at.desc()).all()
    concepts = db.query(Concept).all()
    mmap = _mastery_map(db, user.id)

    mastered = sum(1 for m in mmap.values() if m.status == "mastered")
    needs_work = [c for c in concepts if c.id in mmap and mmap[c.id].status == "needs_work"]
    avg_progress = round(sum(p.progress for p in paths) / len(paths), 1) if paths else 0.0
    attempts_done = db.query(Attempt).filter(Attempt.student_id == user.id, Attempt.status == "submitted").count()
    revisions_due = db.query(RevisionItem).filter(RevisionItem.student_id == user.id, RevisionItem.status.in_(["due", "overdue"])).order_by(RevisionItem.due_at.asc()).all()
    enrolled_ids = [e.classroom_id for e in db.query(Enrollment).filter(Enrollment.student_id == user.id).all()]
    classrooms = db.query(Classroom).filter(Classroom.id.in_(enrolled_ids)).all() if enrolled_ids else []

    recommendations = []
    if any(c.slug == "differentiation" for c in needs_work):
        recommendations.append({
            "title": "Revisit Differentiation before Gradient Descent",
            "reason": "Your knowledge graph links Differentiation directly as a prerequisite. Strengthening derivative sign intuition will speed up optimization mastery.",
            "action_label": "Open AI Tutor",
            "href": "/student/tutor",
        })
    if any(c.slug == "pointers" for c in needs_work):
        recommendations.append({
            "title": "Practice reference order for Linked Lists",
            "reason": "Two recent checks flagged pointer reassignment order. A focused tracing exercise can clear this bottleneck.",
            "action_label": "Inspect Misconceptions",
            "href": "/student/cognitive-profile",
        })
    if not recommendations:
        recommendations.append({
            "title": "Keep momentum with a spaced revision check",
            "reason": "Short retrieval checks update your Bayesian mastery model and extend retention intervals.",
            "action_label": "Start Revision",
            "href": "/student/revision",
        })

    cmap = {c.id: c for c in concepts}
    return {
        "user": {"id": user.id, "full_name": user.full_name, "email": user.email},
        "overview": {
            "active_paths": len([p for p in paths if p.status == "active"]),
            "concepts_mastered": mastered,
            "total_concepts": len(concepts),
            "overall_progress": avg_progress,
            "assessments_completed": attempts_done,
            "streak_days": sp.streak_days if sp else 0,
            "upcoming_revisions": len(revisions_due),
        },
        "continue_learning": [
            {
                "id": p.id,
                "title": p.title,
                "subject": p.subject,
                "mode": p.mode,
                "progress": p.progress,
                "current_chapter": p.current_chapter,
                "last_accessed_at": p.last_accessed_at.isoformat(),
                "is_private": p.is_private,
            }
            for p in paths[:4]
        ],
        "today_plan": [
            {
                "type": "revision",
                "title": f"Revise: {cmap[r.concept_id].name}" if r.concept_id in cmap else "Concept revision",
                "meta": f"{round(r.recall_probability * 100)}% est. recall · {r.status}",
                "href": "/student/revision",
            }
            for r in revisions_due[:3]
        ] + [
            {
                "type": "assessment",
                "title": "Take an adaptive concept check",
                "meta": "12–15 min · updates mastery",
                "href": "/student/assessments",
            }
        ],
        "recommendations": recommendations,
        "classrooms": [{"id": cl.id, "name": cl.name, "subject": cl.subject, "join_code": cl.join_code} for cl in classrooms],
    }


# ---------- Learning Paths ----------
class CreateGoalPathRequest(BaseModel):
    title: str | None = None
    goal: str = Field(min_length=4)
    current_level: str = "Beginner"
    target_level: str = "Intermediate"
    daily_minutes: int = 45
    target_date: str = ""
    language: str = "English"
    subject: str | None = None


class PreviewCurriculumRequest(BaseModel):
    title: str = "Uploaded Syllabus"
    text: str = Field(min_length=5)


class ConfirmCurriculumRequest(BaseModel):
    title: str = Field(min_length=2)
    subject: str = "General"
    mode: str = "curriculum"
    goal: str = ""
    current_level: str = "Beginner"
    target_level: str = "Intermediate"
    daily_minutes: int = 45
    target_date: str = ""
    chapters: list[dict[str, Any]]


@router.get("/learning-paths")
def list_learning_paths(user: User = Depends(require_role("student", "admin")), db: Session = Depends(get_db)):
    paths = db.query(LearningPath).filter(LearningPath.student_id == user.id).order_by(LearningPath.last_accessed_at.desc()).all()
    mmap = _mastery_map(db, user.id)
    out = []
    for p in paths:
        curr = db.query(Curriculum).filter(Curriculum.learning_path_id == p.id).first()
        chapters = curr.structure if curr else []
        topic_ids = [t.get("concept_id") for ch in chapters for t in ch.get("topics", []) if t.get("concept_id")]
        completed = sum(1 for cid in topic_ids if cid in mmap and mmap[cid].status == "mastered")
        out.append({
            "id": p.id,
            "title": p.title,
            "subject": p.subject,
            "mode": p.mode,
            "goal": p.goal,
            "current_level": p.current_level,
            "target_level": p.target_level,
            "status": p.status,
            "is_private": p.is_private,
            "progress": p.progress,
            "current_chapter": p.current_chapter,
            "chapter_count": len(chapters),
            "total_concepts": len(topic_ids),
            "completed_concepts": completed,
            "last_accessed_at": p.last_accessed_at.isoformat(),
        })
    return out


@router.post("/learning-paths/preview-goal")
def preview_goal_path(body: CreateGoalPathRequest, _user: User = Depends(require_role("student", "admin"))):
    chapters = generate_goal_roadmap(body.goal, body.current_level, body.target_level)
    return {"chapters": chapters, "suggested_title": body.title or body.goal.strip()[:56]}


@router.post("/learning-paths/preview-curriculum")
def preview_curriculum(body: PreviewCurriculumRequest, _user: User = Depends(require_role("student", "admin"))):
    chapters = extract_topics_from_text(body.text, body.title)
    return {"chapters": chapters}


@router.post("/learning-paths/confirm", status_code=status.HTTP_201_CREATED)
def confirm_learning_path(body: ConfirmCurriculumRequest, user: User = Depends(require_role("student", "admin")), db: Session = Depends(get_db)):
    if not body.chapters:
        raise HTTPException(status_code=400, detail="Add at least one chapter before confirming.")

    # Reuse existing concepts whenever slugs/names match (knowledge reuse across paths!)
    existing = db.query(Concept).all()
    by_slug = {c.slug: c for c in existing}
    by_name = {c.name.lower(): c for c in existing}

    normalized_chapters = []
    first_chapter = body.chapters[0].get("chapter", "Module 1")
    for ch in body.chapters:
        topics_out = []
        for t in ch.get("topics", []):
            title = (t.get("title") or "").strip()
            if not title:
                continue
            slug = t.get("slug") or re.sub(r"[^a-z0-9]+", "-", title.lower()).strip("-")[:60]
            concept = by_slug.get(slug) or by_name.get(title.lower())
            if not concept:
                concept = Concept(
                    slug=slug,
                    name=title,
                    subject=body.subject,
                    description=t.get("summary") or f"Core principles and applications of {title}.",
                    difficulty=0.5,
                    estimated_minutes=25,
                    owner_scope=f"user:{user.id}",
                )
                db.add(concept)
                db.flush()
                by_slug[slug] = concept
                by_name[title.lower()] = concept
            topics_out.append({
                "concept_id": concept.id,
                "title": concept.name,
                "summary": t.get("summary") or concept.description,
            })
        if topics_out:
            normalized_chapters.append({"chapter": ch.get("chapter", "Module"), "topics": topics_out})

    path = LearningPath(
        student_id=user.id,
        title=body.title.strip(),
        subject=body.subject.strip() or "General",
        mode=body.mode,
        goal=body.goal.strip() or body.title.strip(),
        current_level=body.current_level,
        target_level=body.target_level,
        daily_minutes=body.daily_minutes,
        target_date=body.target_date,
        status="active",
        is_private=True,
        progress=0.0,
        current_chapter=first_chapter,
    )
    db.add(path)
    db.flush()
    db.add(Curriculum(learning_path_id=path.id, structure=normalized_chapters, confirmed_at=_now()))
    db.commit()
    return {"id": path.id, "title": path.title, "chapters": normalized_chapters}


@router.patch("/learning-paths/{path_id}/status")
def update_path_status(path_id: str, payload: dict, user: User = Depends(require_role("student", "admin")), db: Session = Depends(get_db)):
    path = db.query(LearningPath).filter(LearningPath.id == path_id, LearningPath.student_id == user.id).first()
    if not path:
        raise HTTPException(status_code=404, detail="Learning path not found.")
    new_status = payload.get("status", "active")
    if new_status not in ("active", "paused", "archived", "completed"):
        raise HTTPException(status_code=400, detail="Invalid status.")
    path.status = new_status
    db.commit()
    return {"id": path.id, "status": path.status}


@router.patch("/learning-paths/{path_id}")
def edit_learning_path(path_id: str, payload: dict, user: User = Depends(require_role("student", "admin")), db: Session = Depends(get_db)):
    path = db.query(LearningPath).filter(LearningPath.id == path_id, LearningPath.student_id == user.id).first()
    if not path:
        raise HTTPException(status_code=404, detail="Learning path not found.")
    if "title" in payload and str(payload["title"]).strip():
        path.title = str(payload["title"]).strip()
    if "goal" in payload and str(payload["goal"]).strip():
        path.goal = str(payload["goal"]).strip()
    if "target_level" in payload:
        path.target_level = str(payload["target_level"])
    if "daily_minutes" in payload:
        path.daily_minutes = max(15, min(360, int(payload["daily_minutes"])))
    db.commit()
    return {"ok": True, "id": path.id, "title": path.title, "goal": path.goal}


@router.delete("/learning-paths/{path_id}")
def delete_learning_path(path_id: str, user: User = Depends(require_role("student", "admin")), db: Session = Depends(get_db)):
    path = db.query(LearningPath).filter(LearningPath.id == path_id, LearningPath.student_id == user.id).first()
    if not path:
        raise HTTPException(status_code=404, detail="Learning path not found.")
    db.delete(path)
    db.commit()
    return {"ok": True}


# ---------- Student Assignments ----------
@router.get("/assignments")
def list_student_assignments(user: User = Depends(require_role("student", "admin")), db: Session = Depends(get_db)):
    enrolled = [e.classroom_id for e in db.query(Enrollment).filter(Enrollment.student_id == user.id, Enrollment.status == "active").all()]
    if not enrolled:
        return []
    classes = {c.id: c for c in db.query(Classroom).filter(Classroom.id.in_(enrolled)).all()}
    asgs = db.query(Assignment).filter(Assignment.classroom_id.in_(enrolled), Assignment.status == "published").order_by(Assignment.created_at.desc()).all()
    out = []
    for a in asgs:
        sub = db.query(Submission).filter(Submission.assignment_id == a.id, Submission.student_id == user.id).first()
        out.append({
            "id": a.id,
            "title": a.title,
            "description": a.description,
            "subject": a.subject,
            "classroom_name": classes[a.classroom_id].name if a.classroom_id in classes else "Classroom",
            "tasks": a.tasks or [],
            "due_at": a.due_at,
            "max_marks": a.max_marks,
            "submission_format": a.submission_format,
            "submission": {
                "id": sub.id,
                "content": sub.content,
                "marks": sub.marks,
                "teacher_feedback": sub.teacher_feedback,
                "status": sub.status,
                "submitted_at": sub.submitted_at.strftime("%Y-%m-%d"),
            } if sub else None,
        })
    return out


@router.post("/assignments/{assignment_id}/submit")
def submit_student_assignment(assignment_id: str, payload: dict, user: User = Depends(require_role("student", "admin")), db: Session = Depends(get_db)):
    asg = db.query(Assignment).filter(Assignment.id == assignment_id).first()
    if not asg:
        raise HTTPException(status_code=404, detail="Assignment not found.")
    enrolled = db.query(Enrollment).filter(Enrollment.classroom_id == asg.classroom_id, Enrollment.student_id == user.id, Enrollment.status == "active").first()
    if not enrolled and user.role != "admin":
        raise HTTPException(status_code=403, detail="You are not enrolled in this classroom.")
    content = (payload.get("content") or "").strip()
    if not content:
        raise HTTPException(status_code=400, detail="Submission content cannot be empty.")

    suggested_marks = round(min(asg.max_marks, max(asg.max_marks * 0.65, asg.max_marks * (0.7 + min(len(content), 300) / 1200))), 1)
    ai_note = {
        "suggested_marks": suggested_marks,
        "notes": "Submission received with structured reasoning. Educator should verify edge-case coverage and assign final marks.",
    }
    sub = db.query(Submission).filter(Submission.assignment_id == asg.id, Submission.student_id == user.id).first()
    if sub:
        sub.content = content
        sub.status = "submitted"
        sub.ai_suggestion = ai_note
        sub.submitted_at = _now()
    else:
        sub = Submission(
            assignment_id=asg.id,
            student_id=user.id,
            content=content,
            ai_suggestion=ai_note,
            status="submitted",
        )
        db.add(sub)
    db.add(Notification(user_id=asg.teacher_id, title=f"Submission received: {asg.title}", message=f"{user.full_name} submitted work for review.", category="submission", link="/teacher/assignments"))
    db.commit()
    return {"ok": True, "id": sub.id, "status": sub.status}


@router.get("/learning-paths/{path_id}")
def get_learning_workspace(path_id: str, user: User = Depends(require_role("student", "admin")), db: Session = Depends(get_db)):
    path = db.query(LearningPath).filter(LearningPath.id == path_id, LearningPath.student_id == user.id).first()
    if not path:
        raise HTTPException(status_code=404, detail="Learning path not found.")
    path.last_accessed_at = _now()
    db.commit()

    curr = db.query(Curriculum).filter(Curriculum.learning_path_id == path.id).first()
    mmap = _mastery_map(db, user.id)
    chapters_out = []
    for ch in (curr.structure if curr else []):
        topics = []
        for t in ch.get("topics", []):
            cid = t.get("concept_id")
            m = mmap.get(cid) if cid else None
            prereqs = get_weak_prerequisites_for_student(db, user.id, cid, threshold=0.40) if cid else []
            topics.append({
                "concept_id": cid,
                "title": t.get("title"),
                "summary": t.get("summary"),
                "mastery_pct": round((m.p_mastery if m else 0.15) * 100, 1),
                "status": m.status if m else "not_started",
                "self_reported_understood": bool(m.self_reported_understood) if m else False,
                "marked_for_revision": bool(m.marked_for_revision) if m else False,
                "weak_prerequisites": prereqs,
            })
        chapters_out.append({"chapter": ch.get("chapter"), "topics": topics})

    return {
        "path": {
            "id": path.id,
            "title": path.title,
            "subject": path.subject,
            "mode": path.mode,
            "goal": path.goal,
            "progress": path.progress,
            "current_chapter": path.current_chapter,
            "is_private": path.is_private,
        },
        "chapters": chapters_out,
    }


@router.get("/concepts/{concept_id}/lesson")
def get_concept_lesson(
    concept_id: str,
    mode: str = Query("standard"),
    user: User = Depends(require_role("student", "admin")),
    db: Session = Depends(get_db),
):
    concept = db.query(Concept).filter(Concept.id == concept_id).first()
    if not concept:
        raise HTTPException(status_code=404, detail="Concept not found.")
    m = db.query(LearnerMastery).filter(LearnerMastery.student_id == user.id, LearnerMastery.concept_id == concept.id).first()
    pm = m.p_mastery if m else 0.15
    lesson = generate_lesson_content(concept, mode=mode, student_mastery=pm)
    prereqs = get_prerequisites(db, concept.id)
    mmap = _mastery_map(db, user.id)
    lesson["mastery_pct"] = round(pm * 100, 1)
    lesson["status"] = m.status if m else "not_started"
    lesson["evidence_count"] = m.evidence_count if m else 0
    lesson["self_reported_understood"] = bool(m.self_reported_understood) if m else False
    lesson["marked_for_revision"] = bool(m.marked_for_revision) if m else False
    lesson["prerequisites"] = [
        {"id": p.id, "name": p.name, "mastery_pct": round((mmap[p.id].p_mastery if p.id in mmap else 0.15) * 100, 1), "status": mmap[p.id].status if p.id in mmap else "not_started"}
        for p in prereqs
    ]
    return lesson


@router.post("/concepts/{concept_id}/signal")
def record_learner_signal(
    concept_id: str,
    payload: dict,
    user: User = Depends(require_role("student", "admin")),
    db: Session = Depends(get_db),
):
    """Record self-reported understanding or revision bookmark.

    IMPORTANT (PRD Requirement): Clicking "I Understand" NEVER auto-marks a concept as mastered.
    """
    concept = db.query(Concept).filter(Concept.id == concept_id).first()
    if not concept:
        raise HTTPException(status_code=404, detail="Concept not found.")
    m = _ensure_mastery(db, user.id, concept.id)
    signal = payload.get("signal")
    message = ""
    if signal == "understand":
        m.self_reported_understood = True
        message = "Self-reported confidence recorded. Take a quick assessment to verify and update actual mastery."
    elif signal == "confused":
        m.self_reported_understood = False
        m.marked_for_revision = True
        db.add(
            MisconceptionEvent(
                student_id=user.id,
                concept_id=concept.id,
                error_category="conceptual",
                hypothesis=f"Student reported confusion while studying {concept.name}. Recommend prerequisite check or simpler analogy.",
                evidence={"source": "self_signal"},
                status="investigating",
            )
        )
        message = "Flagged for targeted diagnosis. Try 'Explain Simply' or open the AI Tutor."
    elif signal == "mark_revision":
        m.marked_for_revision = True
        existing_rev = db.query(RevisionItem).filter(RevisionItem.student_id == user.id, RevisionItem.concept_id == concept.id).first()
        if not existing_rev:
            db.add(RevisionItem(student_id=user.id, concept_id=concept.id, due_at=_now() + timedelta(days=1), status="due", recall_probability=0.68))
        else:
            existing_rev.status = "due"
            existing_rev.due_at = _now() + timedelta(hours=6)
        message = f"{concept.name} added to your Revision Center."
    else:
        raise HTTPException(status_code=400, detail="Unsupported signal.")
    db.commit()
    return {
        "ok": True,
        "message": message,
        "mastery_pct": round(m.p_mastery * 100, 1),
        "status": m.status,
        "self_reported_understood": m.self_reported_understood,
        "marked_for_revision": m.marked_for_revision,
    }


# ---------- Join Classroom ----------
@router.post("/classrooms/join")
def join_classroom(payload: dict, user: User = Depends(require_role("student")), db: Session = Depends(get_db)):
    code = (payload.get("join_code") or "").strip().upper()
    if not code:
        raise HTTPException(status_code=400, detail="Please enter a classroom code.")
    classroom = db.query(Classroom).filter(Classroom.join_code == code).first()
    if not classroom:
        raise HTTPException(status_code=404, detail="That classroom code isn't valid.")
    existing = db.query(Enrollment).filter(Enrollment.classroom_id == classroom.id, Enrollment.student_id == user.id).first()
    if not existing:
        db.add(Enrollment(classroom_id=classroom.id, student_id=user.id, status="active"))
        db.commit()
    return {"ok": True, "classroom": {"id": classroom.id, "name": classroom.name, "subject": classroom.subject}}


# ---------- Knowledge Graph ----------
@router.get("/knowledge-graph")
def get_knowledge_graph(
    subject: str | None = None,
    user: User = Depends(require_role("student", "admin")),
    db: Session = Depends(get_db),
):
    q = db.query(Concept)
    if subject and subject.lower() != "all":
        q = q.filter(Concept.subject == subject)
    concepts = q.all()
    cids = {c.id for c in concepts}
    edges = [
        e for e in db.query(KnowledgeEdge).all()
        if e.from_concept_id in cids and e.to_concept_id in cids
    ]
    mmap = _mastery_map(db, user.id)
    subjects = sorted({c.subject for c in db.query(Concept).all()})

    nodes = []
    for c in concepts:
        m = mmap.get(c.id)
        rev = db.query(RevisionItem).filter(RevisionItem.student_id == user.id, RevisionItem.concept_id == c.id).first()
        nodes.append({
            "id": c.id,
            "slug": c.slug,
            "name": c.name,
            "subject": c.subject,
            "description": c.description,
            "difficulty": c.difficulty,
            "mastery_pct": round((m.p_mastery if m else 0.15) * 100, 1),
            "status": m.status if m else "not_started",
            "evidence_count": m.evidence_count if m else 0,
            "last_practiced_at": m.last_practiced_at.isoformat() if m and m.last_practiced_at else None,
            "next_revision": rev.due_at.strftime("%Y-%m-%d") if rev else None,
        })
    edge_out = [
        {"id": e.id, "source": e.from_concept_id, "target": e.to_concept_id, "type": e.edge_type, "confidence": e.confidence}
        for e in edges
    ]
    return {"nodes": nodes, "edges": edge_out, "subjects": subjects}


# ---------- AI Tutor ----------
@router.get("/tutor/threads")
def list_tutor_threads(user: User = Depends(require_role("student", "admin")), db: Session = Depends(get_db)):
    threads = db.query(TutorThread).filter(TutorThread.student_id == user.id).order_by(TutorThread.updated_at.desc()).all()
    out = []
    for t in threads:
        msgs = db.query(TutorMessage).filter(TutorMessage.thread_id == t.id).order_by(TutorMessage.created_at.asc()).all()
        out.append({
            "id": t.id,
            "title": t.title,
            "updated_at": t.updated_at.isoformat(),
            "messages": [
                {"id": m.id, "sender": m.sender, "content": m.content, "metadata": m.metadata_json or {}, "created_at": m.created_at.isoformat()}
                for m in msgs
            ],
        })
    return out


@router.post("/tutor/message")
async def send_tutor_message(payload: dict, user: User = Depends(require_role("student", "admin")), db: Session = Depends(get_db)):
    content = (payload.get("message") or "").strip()
    if not content:
        raise HTTPException(status_code=400, detail="Message cannot be empty.")
    thread_id = payload.get("thread_id")
    concept_id = payload.get("concept_id")
    concept = db.query(Concept).filter(Concept.id == concept_id).first() if concept_id else None

    if thread_id:
        thread = db.query(TutorThread).filter(TutorThread.id == thread_id, TutorThread.student_id == user.id).first()
        if not thread:
            raise HTTPException(status_code=404, detail="Conversation not found.")
    else:
        thread = TutorThread(student_id=user.id, title=content[:60], active_concept_id=concept.id if concept else None, is_private=True)
        db.add(thread)
        db.flush()

    student_msg = TutorMessage(thread_id=thread.id, sender="student", content=content)
    db.add(student_msg)
    db.flush()

    result = await run_tutor_orchestration(db, user.id, content, active_concept=concept)
    ai_msg = TutorMessage(
        thread_id=thread.id,
        sender="aether",
        content=result["reply"],
        metadata_json={
            "detour_prerequisites": result["detour_prerequisites"],
            "agent_trace": result["agent_trace"],
            "concept": result["concept"],
            "model": result["model"],
        },
    )
    thread.updated_at = _now()
    db.add(ai_msg)
    db.commit()
    return {
        "thread_id": thread.id,
        "thread_title": thread.title,
        "message": {"id": ai_msg.id, "sender": "aether", "content": ai_msg.content, "metadata": ai_msg.metadata_json},
    }


@router.delete("/tutor/threads/{thread_id}")
def delete_tutor_thread(thread_id: str, user: User = Depends(require_role("student", "admin")), db: Session = Depends(get_db)):
    thread = db.query(TutorThread).filter(TutorThread.id == thread_id, TutorThread.student_id == user.id).first()
    if not thread:
        raise HTTPException(status_code=404, detail="Conversation not found.")
    db.delete(thread)
    db.commit()
    return {"ok": True}


@router.patch("/misconceptions/{event_id}")
def update_misconception_status(event_id: str, payload: dict, user: User = Depends(require_role("student", "admin")), db: Session = Depends(get_db)):
    ev = db.query(MisconceptionEvent).filter(MisconceptionEvent.id == event_id, MisconceptionEvent.student_id == user.id).first()
    if not ev:
        raise HTTPException(status_code=404, detail="Misconception record not found.")
    new_status = payload.get("status", "resolved")
    if new_status not in ("open", "investigating", "resolved"):
        raise HTTPException(status_code=400, detail="Invalid status.")
    ev.status = new_status
    db.commit()
    return {"ok": True, "id": ev.id, "status": ev.status}


@router.post("/revision/{item_id}/reschedule")
def reschedule_revision(item_id: str, payload: dict, user: User = Depends(require_role("student", "admin")), db: Session = Depends(get_db)):
    item = db.query(RevisionItem).filter(RevisionItem.id == item_id, RevisionItem.student_id == user.id).first()
    if not item:
        raise HTTPException(status_code=404, detail="Revision item not found.")
    days = max(1, min(30, int(payload.get("days", 2))))
    item.due_at = _now() + timedelta(days=days)
    item.status = "scheduled"
    db.commit()
    return {"ok": True, "due_at": item.due_at.isoformat(), "status": item.status}


@router.delete("/digital-twin/{sim_id}")
def delete_simulation(sim_id: str, user: User = Depends(require_role("student", "admin")), db: Session = Depends(get_db)):
    sim = db.query(Simulation).filter(Simulation.id == sim_id, Simulation.student_id == user.id).first()
    if not sim:
        raise HTTPException(status_code=404, detail="Simulation not found.")
    db.delete(sim)
    db.commit()
    return {"ok": True}


# ---------- Cognitive Profile & Misconceptions ----------
@router.get("/cognitive-profile")
def get_cognitive_profile(user: User = Depends(require_role("student", "admin")), db: Session = Depends(get_db)):
    concepts = {c.id: c for c in db.query(Concept).all()}
    mastery_rows = db.query(LearnerMastery).filter(LearnerMastery.student_id == user.id).all()
    history_rows = db.query(MasteryHistory).filter(MasteryHistory.student_id == user.id).order_by(MasteryHistory.recorded_at.asc()).all()
    misc_rows = db.query(MisconceptionEvent).filter(MisconceptionEvent.student_id == user.id).order_by(MisconceptionEvent.created_at.desc()).all()

    by_status = {"mastered": 0, "in_progress": 0, "needs_work": 0, "not_started": 0}
    subject_buckets: dict[str, list[float]] = {}
    concept_perf = []

    seen_ids = set()
    for m in mastery_rows:
        c = concepts.get(m.concept_id)
        if not c:
            continue
        seen_ids.add(c.id)
        by_status[m.status] = by_status.get(m.status, 0) + 1
        pct = round(m.p_mastery * 100, 1)
        subject_buckets.setdefault(c.subject, []).append(pct)
        days_since = (_now() - (m.last_practiced_at.replace(tzinfo=timezone.utc) if m.last_practiced_at and m.last_practiced_at.tzinfo is None else (m.last_practiced_at or _now()))).total_seconds() / 86400.0
        concept_perf.append({
            "id": c.id,
            "name": c.name,
            "subject": c.subject,
            "mastery_pct": pct,
            "retention_pct": round(estimate_recall_probability(max(0, days_since), m.stability_days) * 100, 1),
            "evidence_count": m.evidence_count,
            "status": m.status,
            "self_reported_understood": m.self_reported_understood,
        })

    for cid, c in concepts.items():
        if cid not in seen_ids:
            by_status["not_started"] += 1
            concept_perf.append({"id": c.id, "name": c.name, "subject": c.subject, "mastery_pct": 15.0, "retention_pct": 25.0, "evidence_count": 0, "status": "not_started", "self_reported_understood": False})

    concept_perf.sort(key=lambda r: r["mastery_pct"])
    subject_summary = [
        {"subject": subj, "avg_mastery": round(sum(vals) / len(vals), 1)}
        for subj, vals in subject_buckets.items()
    ]

    return {
        "distribution": [{"status": k, "count": v} for k, v in by_status.items()],
        "subjects": subject_summary,
        "concepts": concept_perf,
        "history": [
            {"concept": concepts[h.concept_id].name if h.concept_id in concepts else "Concept", "before": round(h.p_before * 100, 1), "after": round(h.p_after * 100, 1), "reason": h.reason, "date": h.recorded_at.strftime("%b %d")}
            for h in history_rows[-14:]
        ],
        "misconceptions": [
            {
                "id": e.id,
                "concept": concepts[e.concept_id].name if e.concept_id in concepts else "General",
                "concept_id": e.concept_id,
                "error_category": e.error_category,
                "hypothesis": e.hypothesis,
                "evidence": e.evidence,
                "status": e.status,
                "created_at": e.created_at.strftime("%Y-%m-%d"),
            }
            for e in misc_rows
        ],
    }


@router.post("/misconceptions/analyze")
def analyze_mistake(payload: dict, user: User = Depends(require_role("student", "admin")), db: Session = Depends(get_db)):
    concept_name = (payload.get("concept_name") or "Selected concept").strip()
    prompt = (payload.get("prompt") or "").strip()
    student_answer = (payload.get("student_answer") or "").strip()
    answer_key = (payload.get("answer_key") or "").strip()
    concept = db.query(Concept).filter(Concept.name.ilike(f"%{concept_name}%")).first()
    prereq_mastery = 0.7
    if concept:
        weak = get_weak_prerequisites_for_student(db, user.id, concept.id, threshold=0.9)
        if weak:
            prereq_mastery = min(w["mastery_pct"] for w in weak) / 100.0
    result = classify_error(prompt, student_answer, answer_key, concept.name if concept else concept_name, prerequisite_mastery=prereq_mastery)
    ev = MisconceptionEvent(
        student_id=user.id,
        concept_id=concept.id if concept else None,
        error_category=result["error_category"],
        hypothesis=result["hypothesis"],
        evidence={"source": "manual_autopsy", "student_answer": student_answer[:180], "confidence": result["confidence"]},
        status="open",
    )
    db.add(ev)
    db.commit()
    return {**result, "id": ev.id}


# ---------- Revision Center ----------
@router.get("/revision")
def get_revision_center(user: User = Depends(require_role("student", "admin")), db: Session = Depends(get_db)):
    items = db.query(RevisionItem).filter(RevisionItem.student_id == user.id).order_by(RevisionItem.due_at.asc()).all()
    concepts = {c.id: c for c in db.query(Concept).all()}
    mmap = _mastery_map(db, user.id)
    now = _now()
    out = []
    for r in items:
        c = concepts.get(r.concept_id)
        if not c:
            continue
        due_dt = r.due_at.replace(tzinfo=timezone.utc) if r.due_at.tzinfo is None else r.due_at
        derived_status = r.status
        if r.status != "completed":
            if due_dt < now - timedelta(hours=1):
                derived_status = "overdue"
            elif due_dt <= now + timedelta(days=1):
                derived_status = "due"
            else:
                derived_status = "scheduled"
        m = mmap.get(r.concept_id)
        out.append({
            "id": r.id,
            "concept_id": c.id,
            "concept_name": c.name,
            "subject": c.subject,
            "due_at": due_dt.isoformat(),
            "interval_days": r.interval_days,
            "repetitions": r.repetitions,
            "recall_probability_pct": round(r.recall_probability * 100, 1),
            "mastery_pct": round((m.p_mastery if m else 0.15) * 100, 1),
            "status": derived_status,
        })
    avg_stab = sum(mmap[c_id].stability_days for c_id in mmap) / max(1, len(mmap)) if mmap else 4.0
    return {"items": out, "forgetting_curve": build_forgetting_curve(avg_stab)}


@router.post("/revision/{item_id}/complete")
def complete_revision(item_id: str, payload: dict, user: User = Depends(require_role("student", "admin")), db: Session = Depends(get_db)):
    item = db.query(RevisionItem).filter(RevisionItem.id == item_id, RevisionItem.student_id == user.id).first()
    if not item:
        raise HTTPException(status_code=404, detail="Revision item not found.")
    score = float(payload.get("score", 0.85))  # 0.0–1.0
    sched = next_revision_schedule(item.interval_days, item.ease_factor, item.repetitions, score)
    item.interval_days = float(sched["interval_days"])
    item.ease_factor = float(sched["ease_factor"])
    item.repetitions = int(sched["repetitions"])
    item.due_at = sched["due_at"]  # type: ignore[assignment]
    item.recall_probability = float(sched["recall_probability"])
    item.last_score = score
    item.status = str(sched["status"])

    m = _ensure_mastery(db, user.id, item.concept_id)
    p_before = m.p_mastery
    m.p_mastery = bkt_update(m.p_mastery, correct=(score >= 0.6), p_learn=m.p_learn, p_slip=m.p_slip, p_guess=m.p_guess)
    m.evidence_count += 1
    m.stability_days = float(sched["stability_days"])
    m.last_practiced_at = _now()
    m.status = classify_status(m.p_mastery, m.evidence_count)
    db.add(MasteryHistory(student_id=user.id, concept_id=item.concept_id, p_before=p_before, p_after=m.p_mastery, reason="revision"))
    db.commit()
    return {
        "ok": True,
        "next_interval_days": item.interval_days,
        "mastery_before_pct": round(p_before * 100, 1),
        "mastery_after_pct": round(m.p_mastery * 100, 1),
        "status": m.status,
    }


# ---------- Adaptive Assessments ----------
@router.get("/assessments")
def list_assessments(user: User = Depends(require_role("student", "admin")), db: Session = Depends(get_db)):
    enrolled = [e.classroom_id for e in db.query(Enrollment).filter(Enrollment.student_id == user.id).all()]
    all_a = db.query(Assessment).filter(Assessment.published == True).order_by(Assessment.created_at.desc()).all()  # noqa: E712
    visible = [a for a in all_a if a.creator_id == user.id or (a.classroom_id and a.classroom_id in enrolled)]
    out = []
    for a in visible:
        qcount = db.query(Question).filter(Question.assessment_id == a.id).count()
        latest = db.query(Attempt).filter(Attempt.assessment_id == a.id, Attempt.student_id == user.id, Attempt.status == "submitted").order_by(Attempt.submitted_at.desc()).first()
        out.append({
            "id": a.id,
            "title": a.title,
            "subject": a.subject,
            "chapter": a.chapter,
            "assessment_type": a.assessment_type,
            "difficulty": a.difficulty,
            "duration_minutes": a.duration_minutes,
            "question_count": qcount,
            "last_score": latest.score if latest else None,
            "max_score": latest.max_score if latest else qcount,
        })
    return out


@router.post("/assessments/generate", status_code=status.HTTP_201_CREATED)
def generate_adaptive_assessment(payload: dict, user: User = Depends(require_role("student", "admin")), db: Session = Depends(get_db)):
    subject = payload.get("subject", "Machine Learning")
    difficulty = payload.get("difficulty", "intermediate")
    count = max(2, min(6, int(payload.get("question_count", 3))))
    q_concepts = db.query(Concept)
    if subject and subject.lower() != "all":
        q_concepts = q_concepts.filter(Concept.subject == subject)
    concepts = q_concepts.all() or db.query(Concept).limit(count).all()
    mmap = _mastery_map(db, user.id)
    # Prioritize concepts with lower mastery for truly adaptive generation
    concepts.sort(key=lambda c: mmap[c.id].p_mastery if c.id in mmap else 0.15)
    chosen = concepts[:count]

    a = Assessment(
        creator_id=user.id,
        title=f"Adaptive {subject} Check",
        subject=subject,
        chapter="Adaptive Mix",
        assessment_type="adaptive",
        difficulty=difficulty,
        duration_minutes=max(8, count * 4),
        published=True,
    )
    db.add(a)
    db.flush()

    for c in chosen:
        if c.slug == "differentiation":
            db.add(Question(assessment_id=a.id, concept_id=c.id, question_type="math", prompt="What is d/dx of f(x) = 3x^2 at x = 2?", options=[], answer_key="12", explanation="f'(x) = 6x, so f'(2) = 12.", hint="Apply the power rule first."))
        elif c.slug == "gradient-descent":
            db.add(Question(assessment_id=a.id, concept_id=c.id, question_type="mcq", prompt="If the gradient dL/dw is negative (-3.5), how does Gradient Descent update w?", options=["Increase w", "Decrease w", "Set w to zero", "Freeze learning rate"], answer_key="Increase w", explanation="w - lr*(-3.5) adds a positive step toward the minimum.", hint="Subtracting a negative adds.", misconception_tags={"Decrease w": "Sign error in gradient descent update rule."}))
        elif c.slug == "pointers":
            db.add(Question(assessment_id=a.id, concept_id=c.id, question_type="mcq", prompt="What risk arises when two variables alias the same mutable node?", options=["Mutating through one alters what the other observes", "Memory is automatically duplicated", "Compilation always fails", "Pointers become immutable"], answer_key="Mutating through one alters what the other observes", explanation="Both references point to the same underlying address.", hint="Think of two labels on one box."))
        else:
            db.add(Question(
                assessment_id=a.id,
                concept_id=c.id,
                question_type="mcq",
                prompt=f"Which statement best captures the purpose of {c.name}?",
                options=[c.description, f"It replaces all prerequisite foundations in {c.subject}.", "It is only useful for storing static text.", "It guarantees zero error without evaluation."],
                answer_key=c.description,
                explanation=f"Core definition: {c.description}",
                hint="Focus on the precise role of this concept.",
            ))
    db.commit()
    return {"id": a.id, "title": a.title}


@router.get("/assessments/{assessment_id}")
def get_assessment_detail(assessment_id: str, user: User = Depends(require_role("student", "admin")), db: Session = Depends(get_db)):
    a = db.query(Assessment).filter(Assessment.id == assessment_id).first()
    if not a:
        raise HTTPException(status_code=404, detail="Assessment not found.")
    qs = db.query(Question).filter(Question.assessment_id == a.id).all()
    concepts = {c.id: c.name for c in db.query(Concept).all()}
    return {
        "id": a.id,
        "title": a.title,
        "subject": a.subject,
        "difficulty": a.difficulty,
        "duration_minutes": a.duration_minutes,
        "questions": [
            {
                "id": q.id,
                "concept_id": q.concept_id,
                "concept_name": concepts.get(q.concept_id, a.subject),
                "question_type": q.question_type,
                "prompt": q.prompt,
                "options": q.options or [],
                "hint": q.hint,
                "points": q.points,
            }
            for q in qs
        ],
    }


@router.post("/assessments/{assessment_id}/submit")
def submit_assessment(assessment_id: str, payload: dict, user: User = Depends(require_role("student", "admin")), db: Session = Depends(get_db)):
    a = db.query(Assessment).filter(Assessment.id == assessment_id).first()
    if not a:
        raise HTTPException(status_code=404, detail="Assessment not found.")
    answers: dict[str, str] = payload.get("answers", {})
    qs = db.query(Question).filter(Question.assessment_id == a.id).all()
    concepts = {c.id: c for c in db.query(Concept).all()}

    attempt = Attempt(assessment_id=a.id, student_id=user.id, status="submitted", max_score=sum(q.points for q in qs), submitted_at=_now())
    db.add(attempt)
    db.flush()

    total_score = 0.0
    review = []
    mastery_changes = []
    diagnosed = []

    for q in qs:
        ans = str(answers.get(q.id, "")).strip()
        correct = ans.lower() == q.answer_key.strip().lower()
        if not correct and q.question_type == "math":
            try:
                correct = abs(float(ans) - float(q.answer_key)) < 0.01
            except ValueError:
                correct = False
        pts = q.points if correct else 0.0
        total_score += pts
        db.add(Response(attempt_id=attempt.id, question_id=q.id, answer=ans, is_correct=correct, score=pts, feedback=q.explanation))

        delta_info = None
        misc_info = None
        if q.concept_id and q.concept_id in concepts:
            c = concepts[q.concept_id]
            m = _ensure_mastery(db, user.id, c.id)
            p_before = m.p_mastery
            m.p_mastery = bkt_update(m.p_mastery, correct=correct, p_learn=m.p_learn, p_slip=m.p_slip, p_guess=m.p_guess)
            m.evidence_count += 1
            m.last_practiced_at = _now()
            m.status = classify_status(m.p_mastery, m.evidence_count)
            db.add(MasteryHistory(student_id=user.id, concept_id=c.id, p_before=p_before, p_after=m.p_mastery, reason="assessment"))
            delta_info = {"concept": c.name, "before_pct": round(p_before * 100, 1), "after_pct": round(m.p_mastery * 100, 1), "status": m.status}
            mastery_changes.append(delta_info)

            if not correct:
                wrong_tag = (q.misconception_tags or {}).get(ans)
                weak_p = get_weak_prerequisites_for_student(db, user.id, c.id, threshold=0.9)
                pm_min = min((w["mastery_pct"] for w in weak_p), default=70) / 100.0
                diag = classify_error(q.prompt, ans, q.answer_key, c.name, wrong_option_tag=wrong_tag, prerequisite_mastery=pm_min)
                ev = MisconceptionEvent(
                    student_id=user.id,
                    concept_id=c.id,
                    classroom_id=a.classroom_id,
                    error_category=diag["error_category"],
                    hypothesis=diag["hypothesis"],
                    evidence={"assessment": a.title, "submitted": ans, "expected": q.answer_key},
                    status="open",
                )
                db.add(ev)
                misc_info = diag
                diagnosed.append({"concept": c.name, **diag})

        review.append({
            "question_id": q.id,
            "prompt": q.prompt,
            "your_answer": ans,
            "answer_key": q.answer_key,
            "is_correct": correct,
            "explanation": q.explanation,
            "misconception": misc_info,
        })

    attempt.score = total_score
    attempt.summary_json = {"mastery_changes": mastery_changes, "diagnosed": diagnosed}
    db.commit()

    return {
        "attempt_id": attempt.id,
        "score": total_score,
        "max_score": attempt.max_score,
        "percent": round((total_score / max(1, attempt.max_score)) * 100, 1),
        "review": review,
        "mastery_changes": mastery_changes,
        "misconceptions": diagnosed,
    }


# ---------- Digital Twin ----------
@router.get("/digital-twin")
def list_simulations(user: User = Depends(require_role("student", "admin")), db: Session = Depends(get_db)):
    sims = db.query(Simulation).filter(Simulation.student_id == user.id).order_by(Simulation.created_at.desc()).all()
    subjects = sorted({c.subject for c in db.query(Concept).all()})
    return {
        "subjects": subjects,
        "simulations": [
            {"id": s.id, "name": s.name, "inputs": s.inputs_json, "results": s.results_json, "created_at": s.created_at.strftime("%Y-%m-%d")}
            for s in sims
        ],
    }


@router.post("/digital-twin/run")
def run_digital_twin(payload: dict, user: User = Depends(require_role("student", "admin")), db: Session = Depends(get_db)):
    name = (payload.get("name") or "Custom Scenario").strip()
    daily_hours = float(payload.get("daily_hours", 2.0))
    horizon_days = int(payload.get("horizon_days", 30))
    target_mastery = float(payload.get("target_mastery_pct", 80.0)) / 100.0
    selected_subjects = payload.get("subjects") or []

    q = db.query(Concept)
    if selected_subjects:
        q = q.filter(Concept.subject.in_(selected_subjects))
    concepts = q.all()
    mmap = _mastery_map(db, user.id)
    inputs = [
        {"name": c.name, "mastery": mmap[c.id].p_mastery if c.id in mmap else 0.15, "difficulty": c.difficulty, "subject": c.subject}
        for c in concepts
    ]
    res = run_monte_carlo_simulation(inputs, daily_hours=daily_hours, horizon_days=horizon_days, target_mastery=target_mastery)
    sim = Simulation(
        student_id=user.id,
        name=name,
        inputs_json={"daily_hours": daily_hours, "horizon_days": horizon_days, "target_mastery_pct": round(target_mastery * 100), "subjects": selected_subjects},
        results_json=res,
    )
    db.add(sim)
    db.commit()
    return {"id": sim.id, "name": sim.name, "inputs": sim.inputs_json, "results": res}


# ---------- Student Settings ----------
@router.patch("/profile")
def update_student_profile(payload: dict, user: User = Depends(require_role("student", "admin")), db: Session = Depends(get_db)):
    if "full_name" in payload and payload["full_name"].strip():
        user.full_name = payload["full_name"].strip()
    if "preferred_language" in payload:
        user.preferred_language = payload["preferred_language"]
    if "theme" in payload and payload["theme"] in ("dark", "light"):
        user.theme = payload["theme"]
    sp = db.query(StudentProfile).filter(StudentProfile.user_id == user.id).first()
    if sp:
        if "daily_goal_minutes" in payload:
            sp.daily_goal_minutes = int(payload["daily_goal_minutes"])
        if "share_classroom_analytics" in payload:
            sp.share_classroom_analytics = bool(payload["share_classroom_analytics"])
        if "share_private_goals" in payload:
            sp.share_private_goals = bool(payload["share_private_goals"])
    db.commit()
    return {"ok": True}
