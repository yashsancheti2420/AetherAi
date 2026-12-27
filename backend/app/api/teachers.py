from __future__ import annotations

import csv
import io
import secrets
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Response as FastAPIResponse, status
from sqlalchemy.orm import Session

from app.agents.orchestrator import generate_lesson_plan
from app.database.database import get_db
from app.database.models import (
    Assessment,
    Assignment,
    Classroom,
    Concept,
    Document,
    Enrollment,
    LearnerMastery,
    LessonPlan,
    MisconceptionEvent,
    Notification,
    Question,
    Submission,
    User,
)
from app.security.auth import hash_join_code, require_role
from app.security.policies import assert_classroom_owner, assert_teacher_can_view_student

router = APIRouter(prefix="/teacher", tags=["teacher"])


def _now() -> datetime:
    return datetime.now(timezone.utc)


def _teacher_classrooms(db: Session, teacher: User) -> list[Classroom]:
    if teacher.role == "admin":
        return db.query(Classroom).all()
    return db.query(Classroom).filter(Classroom.teacher_id == teacher.id).order_by(Classroom.created_at.desc()).all()


@router.get("/dashboard")
def teacher_dashboard(teacher: User = Depends(require_role("teacher", "admin")), db: Session = Depends(get_db)):
    classes = _teacher_classrooms(db, teacher)
    cids = [c.id for c in classes]
    enrollments = db.query(Enrollment).filter(Enrollment.classroom_id.in_(cids), Enrollment.status == "active").all() if cids else []
    student_ids = list({e.student_id for e in enrollments})
    assignments = db.query(Assignment).filter(Assignment.classroom_id.in_(cids)).all() if cids else []
    a_ids = [a.id for a in assignments]
    submissions = db.query(Submission).filter(Submission.assignment_id.in_(a_ids)).all() if a_ids else []
    pending = sum(1 for s in submissions if s.status == "submitted")

    # Compute collective concept mastery across enrolled students
    concepts = db.query(Concept).filter(Concept.subject.in_([c.subject for c in classes] or ["Data Structures"])).all()
    weak_concepts = []
    all_pcts = []
    for concept in concepts:
        rows = db.query(LearnerMastery).filter(LearnerMastery.concept_id == concept.id, LearnerMastery.student_id.in_(student_ids)).all() if student_ids else []
        if not rows:
            continue
        avg = sum(r.p_mastery for r in rows) / len(rows)
        all_pcts.append(avg * 100)
        struggling = sum(1 for r in rows if r.p_mastery < 0.50)
        if struggling > 0:
            weak_concepts.append({
                "concept_id": concept.id,
                "name": concept.name,
                "subject": concept.subject,
                "avg_mastery_pct": round(avg * 100, 1),
                "struggling_pct": round((struggling / len(rows)) * 100),
                "struggling_count": struggling,
                "total_count": len(rows),
            })
    weak_concepts.sort(key=lambda x: x["avg_mastery_pct"])

    students = {u.id: u for u in db.query(User).filter(User.id.in_(student_ids)).all()} if student_ids else {}
    return {
        "teacher": {"id": teacher.id, "full_name": teacher.full_name, "email": teacher.email},
        "overview": {
            "total_students": len(student_ids),
            "active_classrooms": len(classes),
            "active_assignments": len(assignments),
            "pending_submissions": pending,
            "avg_performance_pct": round(sum(all_pcts) / len(all_pcts), 1) if all_pcts else 0.0,
            "concepts_needing_attention": len(weak_concepts),
        },
        "insights": [
            {
                "title": f"{wc['struggling_pct']}% of enrolled students need reinforcement in {wc['name']}",
                "detail": f"Average demonstrated mastery is {wc['avg_mastery_pct']}% ({wc['struggling_count']}/{wc['total_count']} students below 50%). Consider assigning a targeted tracing exercise.",
                "concept_id": wc["concept_id"],
            }
            for wc in weak_concepts[:3]
        ],
        "classrooms": [
            {
                "id": cl.id,
                "name": cl.name,
                "subject": cl.subject,
                "join_code": cl.join_code,
                "student_count": sum(1 for e in enrollments if e.classroom_id == cl.id),
            }
            for cl in classes
        ],
        "recent_submissions": [
            {
                "id": s.id,
                "student_name": students[s.student_id].full_name if s.student_id in students else "Student",
                "status": s.status,
                "marks": s.marks,
                "submitted_at": s.submitted_at.strftime("%Y-%m-%d"),
            }
            for s in submissions[:5]
        ],
    }


@router.get("/classrooms")
def list_classrooms(teacher: User = Depends(require_role("teacher", "admin")), db: Session = Depends(get_db)):
    classes = _teacher_classrooms(db, teacher)
    out = []
    for cl in classes:
        st_count = db.query(Enrollment).filter(Enrollment.classroom_id == cl.id, Enrollment.status == "active").count()
        asg_count = db.query(Assignment).filter(Assignment.classroom_id == cl.id).count()
        out.append({
            "id": cl.id,
            "name": cl.name,
            "subject": cl.subject,
            "academic_level": cl.academic_level,
            "description": cl.description,
            "academic_year": cl.academic_year,
            "join_code": cl.join_code,
            "student_count": st_count,
            "assignment_count": asg_count,
        })
    return out


@router.post("/classrooms", status_code=status.HTTP_201_CREATED)
def create_classroom(payload: dict, teacher: User = Depends(require_role("teacher", "admin")), db: Session = Depends(get_db)):
    name = (payload.get("name") or "").strip()
    subject = (payload.get("subject") or "General").strip()
    if not name:
        raise HTTPException(status_code=400, detail="Classroom name is required.")
    join_code = f"AE-{secrets.token_hex(3).upper()}"
    cl = Classroom(
        teacher_id=teacher.id,
        name=name,
        subject=subject,
        academic_level=payload.get("academic_level", "Undergraduate"),
        description=payload.get("description", ""),
        academic_year=payload.get("academic_year", "2026-27"),
        join_code=join_code,
        join_code_hash=hash_join_code(join_code),
    )
    db.add(cl)
    db.commit()
    return {"id": cl.id, "name": cl.name, "subject": cl.subject, "join_code": cl.join_code}


@router.patch("/classrooms/{class_id}")
def update_classroom(class_id: str, payload: dict, teacher: User = Depends(require_role("teacher", "admin")), db: Session = Depends(get_db)):
    cl = assert_classroom_owner(db, class_id, teacher)
    for field in ("name", "subject", "academic_level", "description", "academic_year", "curriculum_summary"):
        if field in payload and str(payload[field]).strip():
            setattr(cl, field, str(payload[field]).strip())
    if payload.get("regenerate_code"):
        code = f"AE-{secrets.token_hex(3).upper()}"
        cl.join_code = code
        cl.join_code_hash = hash_join_code(code)
    db.commit()
    return {"ok": True, "join_code": cl.join_code, "name": cl.name}


@router.delete("/classrooms/{class_id}")
def delete_classroom(class_id: str, teacher: User = Depends(require_role("teacher", "admin")), db: Session = Depends(get_db)):
    cl = assert_classroom_owner(db, class_id, teacher)
    db.delete(cl)
    db.commit()
    return {"ok": True}


@router.get("/classrooms/{class_id}")
def get_classroom_detail(class_id: str, teacher: User = Depends(require_role("teacher", "admin")), db: Session = Depends(get_db)):
    cl = assert_classroom_owner(db, class_id, teacher)
    enrollments = db.query(Enrollment).filter(Enrollment.classroom_id == cl.id, Enrollment.status == "active").all()
    student_ids = [e.student_id for e in enrollments]
    students_map = {u.id: u for u in db.query(User).filter(User.id.in_(student_ids)).all()} if student_ids else {}
    subject_concepts = db.query(Concept).filter(Concept.subject == cl.subject).all()
    sc_ids = [c.id for c in subject_concepts]

    student_rows = []
    for e in enrollments:
        u = students_map.get(e.student_id)
        if not u:
            continue
        ms = db.query(LearnerMastery).filter(LearnerMastery.student_id == u.id, LearnerMastery.concept_id.in_(sc_ids)).all() if sc_ids else []
        avg = round((sum(m.p_mastery for m in ms) / len(ms)) * 100, 1) if ms else 15.0
        gaps = [next((c.name for c in subject_concepts if c.id == m.concept_id), "") for m in ms if m.p_mastery < 0.5]
        student_rows.append({
            "id": u.id,
            "full_name": u.full_name,
            "email": u.email,
            "enrolled_at": e.enrolled_at.strftime("%Y-%m-%d"),
            "avg_mastery_pct": avg,
            "knowledge_gaps": [g for g in gaps if g],
        })

    assignments = db.query(Assignment).filter(Assignment.classroom_id == cl.id).all()
    assessments = db.query(Assessment).filter(Assessment.classroom_id == cl.id).all()
    docs = db.query(Document).filter(Document.classroom_id == cl.id).all()
    return {
        "classroom": {
            "id": cl.id,
            "name": cl.name,
            "subject": cl.subject,
            "academic_level": cl.academic_level,
            "description": cl.description,
            "curriculum_summary": cl.curriculum_summary,
            "academic_year": cl.academic_year,
            "join_code": cl.join_code,
        },
        "students": student_rows,
        "assignments": [{"id": a.id, "title": a.title, "due_at": a.due_at, "max_marks": a.max_marks, "status": a.status} for a in assignments],
        "assessments": [{"id": a.id, "title": a.title, "difficulty": a.difficulty, "duration_minutes": a.duration_minutes, "published": a.published} for a in assessments],
        "resources": [{"id": d.id, "title": d.title, "summary": d.summary, "published": d.published} for d in docs],
        "concepts": [{"id": c.id, "name": c.name, "difficulty": c.difficulty} for c in subject_concepts],
    }


@router.get("/classrooms/{class_id}/students/{student_id}")
def get_student_classroom_view(
    class_id: str,
    student_id: str,
    teacher: User = Depends(require_role("teacher", "admin")),
    db: Session = Depends(get_db),
):
    """Privacy-scoped student view: NEVER exposes private independent learning paths or tutor chats."""
    cl = assert_teacher_can_view_student(db, class_id, student_id, teacher)
    student = db.query(User).filter(User.id == student_id).first()
    if not student:
        raise HTTPException(status_code=404, detail="Student not found.")

    subject_concepts = db.query(Concept).filter(Concept.subject == cl.subject).all()
    sc_ids = [c.id for c in subject_concepts]
    ms = db.query(LearnerMastery).filter(LearnerMastery.student_id == student_id, LearnerMastery.concept_id.in_(sc_ids)).all() if sc_ids else []
    mmap = {m.concept_id: m for m in ms}
    miscs = db.query(MisconceptionEvent).filter(MisconceptionEvent.student_id == student_id, MisconceptionEvent.classroom_id == cl.id).all()
    asg_ids = [a.id for a in db.query(Assignment).filter(Assignment.classroom_id == cl.id).all()]
    subs = db.query(Submission).filter(Submission.assignment_id.in_(asg_ids), Submission.student_id == student_id).all() if asg_ids else []

    return {
        "privacy_notice": "Scoped to classroom-related learning data only. Private independent learning goals and AI tutor conversations are excluded.",
        "classroom": {"id": cl.id, "name": cl.name, "subject": cl.subject},
        "student": {"id": student.id, "full_name": student.full_name, "email": student.email},
        "concept_mastery": [
            {
                "name": c.name,
                "mastery_pct": round((mmap[c.id].p_mastery if c.id in mmap else 0.15) * 100, 1),
                "status": mmap[c.id].status if c.id in mmap else "not_started",
                "evidence_count": mmap[c.id].evidence_count if c.id in mmap else 0,
            }
            for c in subject_concepts
        ],
        "misconceptions": [{"category": m.error_category, "hypothesis": m.hypothesis, "status": m.status} for m in miscs],
        "submissions": [{"id": s.id, "marks": s.marks, "status": s.status, "feedback": s.teacher_feedback} for s in subs],
    }


@router.delete("/classrooms/{class_id}/students/{student_id}")
def remove_student(class_id: str, student_id: str, teacher: User = Depends(require_role("teacher", "admin")), db: Session = Depends(get_db)):
    assert_classroom_owner(db, class_id, teacher)
    en = db.query(Enrollment).filter(Enrollment.classroom_id == class_id, Enrollment.student_id == student_id).first()
    if en:
        db.delete(en)
        db.commit()
    return {"ok": True}


# ---------- Teacher Intelligence ----------
@router.get("/intelligence")
def get_teacher_intelligence(class_id: str | None = None, teacher: User = Depends(require_role("teacher", "admin")), db: Session = Depends(get_db)):
    classes = _teacher_classrooms(db, teacher)
    target_classes = [c for c in classes if c.id == class_id] if class_id else classes
    cids = [c.id for c in target_classes]
    enrollments = db.query(Enrollment).filter(Enrollment.classroom_id.in_(cids), Enrollment.status == "active").all() if cids else []
    student_ids = list({e.student_id for e in enrollments})
    subjects = list({c.subject for c in target_classes}) or ["Data Structures"]
    concepts = db.query(Concept).filter(Concept.subject.in_(subjects)).all()

    heatmap = []
    for c in concepts:
        rows = db.query(LearnerMastery).filter(LearnerMastery.concept_id == c.id, LearnerMastery.student_id.in_(student_ids)).all() if student_ids else []
        understood = sum(1 for r in rows if r.p_mastery >= 0.65)
        developing = sum(1 for r in rows if 0.45 <= r.p_mastery < 0.65)
        needs_support = sum(1 for r in rows if r.p_mastery < 0.45)
        avg = round((sum(r.p_mastery for r in rows) / len(rows)) * 100, 1) if rows else 0.0
        heatmap.append({
            "concept_id": c.id,
            "name": c.name,
            "subject": c.subject,
            "understood": understood,
            "developing": developing,
            "needs_support": needs_support,
            "total": len(rows),
            "avg_mastery_pct": avg,
        })
    heatmap.sort(key=lambda x: x["avg_mastery_pct"])

    students = {u.id: u for u in db.query(User).filter(User.id.in_(student_ids)).all()} if student_ids else {}
    risk_indicators = []
    for sid in student_ids:
        rows = db.query(LearnerMastery).filter(LearnerMastery.student_id == sid, LearnerMastery.concept_id.in_([c.id for c in concepts])).all()
        if not rows:
            continue
        avg = round((sum(r.p_mastery for r in rows) / len(rows)) * 100, 1)
        if avg < 60:
            risk_indicators.append({
                "student_id": sid,
                "student_name": students[sid].full_name if sid in students else "Student",
                "avg_mastery_pct": avg,
                "gaps_count": sum(1 for r in rows if r.p_mastery < 0.45),
                "support_note": "Recommend early guided check-in and prerequisite tracing exercise.",
            })

    miscs = db.query(MisconceptionEvent).filter(MisconceptionEvent.classroom_id.in_(cids)).all() if cids else []
    cmap = {c.id: c.name for c in concepts}
    return {
        "classes": [{"id": c.id, "name": c.name, "subject": c.subject} for c in classes],
        "heatmap": heatmap,
        "risk_indicators": risk_indicators,
        "common_misconceptions": [
            {"concept": cmap.get(m.concept_id, "Core Concept"), "category": m.error_category, "hypothesis": m.hypothesis}
            for m in miscs[:6]
        ],
        "recommendations": [
            {
                "title": f"Conduct an additional guided exercise on {h['name']}",
                "detail": f"{h['needs_support']} of {h['total']} students show persistent friction (avg {h['avg_mastery_pct']}%). Pair visual tracing with a 2-question exit check.",
            }
            for h in heatmap[:2] if h["needs_support"] > 0
        ],
    }


# ---------- Assignments & Grading ----------
@router.get("/assignments")
def list_assignments(teacher: User = Depends(require_role("teacher", "admin")), db: Session = Depends(get_db)):
    classes = {c.id: c for c in _teacher_classrooms(db, teacher)}
    asgs = db.query(Assignment).filter(Assignment.classroom_id.in_(list(classes.keys()))).order_by(Assignment.created_at.desc()).all() if classes else []
    out = []
    for a in asgs:
        subs = db.query(Submission).filter(Submission.assignment_id == a.id).all()
        students = {u.id: u.full_name for u in db.query(User).filter(User.id.in_([s.student_id for s in subs])).all()} if subs else {}
        out.append({
            "id": a.id,
            "title": a.title,
            "description": a.description,
            "classroom_id": a.classroom_id,
            "classroom_name": classes[a.classroom_id].name if a.classroom_id in classes else "",
            "subject": a.subject,
            "due_at": a.due_at,
            "max_marks": a.max_marks,
            "status": a.status,
            "submissions": [
                {
                    "id": s.id,
                    "student_id": s.student_id,
                    "student_name": students.get(s.student_id, "Student"),
                    "content": s.content,
                    "marks": s.marks,
                    "ai_suggestion": s.ai_suggestion or {},
                    "teacher_feedback": s.teacher_feedback,
                    "status": s.status,
                }
                for s in subs
            ],
        })
    return out


@router.post("/assignments", status_code=status.HTTP_201_CREATED)
def create_assignment(payload: dict, teacher: User = Depends(require_role("teacher", "admin")), db: Session = Depends(get_db)):
    cl = assert_classroom_owner(db, payload["classroom_id"], teacher)
    a = Assignment(
        classroom_id=cl.id,
        teacher_id=teacher.id,
        title=payload["title"].strip(),
        description=payload.get("description", ""),
        subject=cl.subject,
        due_at=payload.get("due_at", ""),
        max_marks=float(payload.get("max_marks", 20)),
        status=payload.get("status", "published"),
    )
    db.add(a)
    db.flush()
    for e in db.query(Enrollment).filter(Enrollment.classroom_id == cl.id).all():
        db.add(Notification(user_id=e.student_id, title=f"New assignment: {a.title}", message=f"Posted in {cl.name}.", category="assignment", link="/student/learning"))
    db.commit()
    return {"id": a.id, "title": a.title}


@router.patch("/submissions/{submission_id}/grade")
def grade_submission(submission_id: str, payload: dict, teacher: User = Depends(require_role("teacher", "admin")), db: Session = Depends(get_db)):
    sub = db.query(Submission).filter(Submission.id == submission_id).first()
    if not sub:
        raise HTTPException(status_code=404, detail="Submission not found.")
    asg = db.query(Assignment).filter(Assignment.id == sub.assignment_id).first()
    if not asg:
        raise HTTPException(status_code=404, detail="Assignment not found.")
    assert_classroom_owner(db, asg.classroom_id, teacher)
    sub.marks = float(payload["marks"])
    sub.teacher_feedback = payload.get("teacher_feedback", "")
    sub.reviewed_by = teacher.id
    sub.status = "returned"
    db.add(Notification(user_id=sub.student_id, title=f"Feedback received: {asg.title}", message=f"Marks: {sub.marks}/{asg.max_marks}.", category="feedback", link="/student/assignments"))
    db.commit()
    return {"ok": True, "marks": sub.marks, "status": sub.status}


@router.delete("/assignments/{assignment_id}")
def delete_assignment(assignment_id: str, teacher: User = Depends(require_role("teacher", "admin")), db: Session = Depends(get_db)):
    asg = db.query(Assignment).filter(Assignment.id == assignment_id).first()
    if not asg:
        raise HTTPException(status_code=404, detail="Assignment not found.")
    assert_classroom_owner(db, asg.classroom_id, teacher)
    db.delete(asg)
    db.commit()
    return {"ok": True}


@router.delete("/lesson-plans/{plan_id}")
def delete_lesson_plan(plan_id: str, teacher: User = Depends(require_role("teacher", "admin")), db: Session = Depends(get_db)):
    lp = db.query(LessonPlan).filter(LessonPlan.id == plan_id, LessonPlan.teacher_id == teacher.id).first()
    if not lp:
        raise HTTPException(status_code=404, detail="Lesson plan not found.")
    db.delete(lp)
    db.commit()
    return {"ok": True}


@router.patch("/assessments/{assessment_id}")
def update_teacher_assessment(assessment_id: str, payload: dict, teacher: User = Depends(require_role("teacher", "admin")), db: Session = Depends(get_db)):
    a = db.query(Assessment).filter(Assessment.id == assessment_id, Assessment.creator_id == teacher.id).first()
    if not a:
        raise HTTPException(status_code=404, detail="Assessment not found.")
    if "published" in payload:
        a.published = bool(payload["published"])
    if "title" in payload and str(payload["title"]).strip():
        a.title = str(payload["title"]).strip()
    db.commit()
    return {"ok": True, "published": a.published}


@router.delete("/assessments/{assessment_id}")
def delete_teacher_assessment(assessment_id: str, teacher: User = Depends(require_role("teacher", "admin")), db: Session = Depends(get_db)):
    a = db.query(Assessment).filter(Assessment.id == assessment_id, Assessment.creator_id == teacher.id).first()
    if not a:
        raise HTTPException(status_code=404, detail="Assessment not found.")
    db.delete(a)
    db.commit()
    return {"ok": True}


@router.patch("/content/{doc_id}")
def update_content(doc_id: str, payload: dict, teacher: User = Depends(require_role("teacher", "admin")), db: Session = Depends(get_db)):
    doc = db.query(Document).filter(Document.id == doc_id, Document.owner_id == teacher.id).first()
    if not doc:
        raise HTTPException(status_code=404, detail="Resource not found.")
    if "published" in payload:
        doc.published = bool(payload["published"])
    if "classroom_id" in payload:
        doc.classroom_id = payload["classroom_id"] or None
    if "title" in payload and str(payload["title"]).strip():
        doc.title = str(payload["title"]).strip()
    db.commit()
    return {"ok": True, "published": doc.published}


@router.delete("/content/{doc_id}")
def delete_content(doc_id: str, teacher: User = Depends(require_role("teacher", "admin")), db: Session = Depends(get_db)):
    doc = db.query(Document).filter(Document.id == doc_id, Document.owner_id == teacher.id).first()
    if not doc:
        raise HTTPException(status_code=404, detail="Resource not found.")
    db.delete(doc)
    db.commit()
    return {"ok": True}


@router.patch("/profile")
def update_teacher_profile(payload: dict, teacher: User = Depends(require_role("teacher", "admin")), db: Session = Depends(get_db)):
    if "full_name" in payload and str(payload["full_name"]).strip():
        teacher.full_name = str(payload["full_name"]).strip()
    if "theme" in payload and payload["theme"] in ("dark", "light"):
        teacher.theme = payload["theme"]
    from app.database.models import TeacherProfile
    tp = db.query(TeacherProfile).filter(TeacherProfile.user_id == teacher.id).first()
    if tp:
        for field in ("institution_name", "department", "designation"):
            if field in payload:
                setattr(tp, field, str(payload[field]))
        if "teaching_subjects" in payload and isinstance(payload["teaching_subjects"], list):
            tp.teaching_subjects = payload["teaching_subjects"]
    db.commit()
    return {"ok": True}


# ---------- Lesson Planner ----------
@router.get("/lesson-plans")
def list_lesson_plans(teacher: User = Depends(require_role("teacher", "admin")), db: Session = Depends(get_db)):
    plans = db.query(LessonPlan).filter(LessonPlan.teacher_id == teacher.id).order_by(LessonPlan.updated_at.desc()).all()
    return [
        {
            "id": p.id,
            "subject": p.subject,
            "topic": p.topic,
            "class_level": p.class_level,
            "duration_minutes": p.duration_minutes,
            "approach": p.approach,
            "objectives": p.objectives or [],
            "sections": p.sections or [],
            "status": p.status,
        }
        for p in plans
    ]


@router.post("/lesson-plans/generate", status_code=status.HTTP_201_CREATED)
def create_lesson_plan(payload: dict, teacher: User = Depends(require_role("teacher", "admin")), db: Session = Depends(get_db)):
    gen = generate_lesson_plan(
        subject=payload.get("subject", "Computer Science"),
        topic=payload.get("topic", "Core Concepts"),
        class_level=payload.get("class_level", "Undergraduate"),
        duration_minutes=int(payload.get("duration_minutes", 60)),
        approach=payload.get("approach", "Interactive & Problem-Based"),
        objectives=payload.get("objectives", []),
    )
    lp = LessonPlan(
        teacher_id=teacher.id,
        classroom_id=payload.get("classroom_id"),
        subject=payload.get("subject", "Computer Science"),
        topic=payload.get("topic", "Core Concepts"),
        class_level=payload.get("class_level", "Undergraduate"),
        duration_minutes=int(payload.get("duration_minutes", 60)),
        approach=payload.get("approach", "Interactive & Problem-Based"),
        objectives=gen["objectives"],
        sections=gen["sections"],
        status="draft",
    )
    db.add(lp)
    db.commit()
    return {
        "id": lp.id,
        "subject": lp.subject,
        "topic": lp.topic,
        "objectives": lp.objectives,
        "sections": lp.sections,
        "status": lp.status,
    }


@router.patch("/lesson-plans/{plan_id}")
def update_lesson_plan(plan_id: str, payload: dict, teacher: User = Depends(require_role("teacher", "admin")), db: Session = Depends(get_db)):
    lp = db.query(LessonPlan).filter(LessonPlan.id == plan_id, LessonPlan.teacher_id == teacher.id).first()
    if not lp:
        raise HTTPException(status_code=404, detail="Lesson plan not found.")
    if "status" in payload:
        lp.status = payload["status"]
    if "sections" in payload:
        lp.sections = payload["sections"]
    db.commit()
    return {"ok": True, "status": lp.status}


# ---------- Teacher Assessments ----------
@router.get("/assessments")
def teacher_assessments(teacher: User = Depends(require_role("teacher", "admin")), db: Session = Depends(get_db)):
    rows = db.query(Assessment).filter(Assessment.creator_id == teacher.id).order_by(Assessment.created_at.desc()).all()
    out = []
    for a in rows:
        qs = db.query(Question).filter(Question.assessment_id == a.id).all()
        out.append({
            "id": a.id,
            "title": a.title,
            "subject": a.subject,
            "difficulty": a.difficulty,
            "duration_minutes": a.duration_minutes,
            "published": a.published,
            "questions": [{"id": q.id, "prompt": q.prompt, "question_type": q.question_type, "answer_key": q.answer_key} for q in qs],
        })
    return out


@router.post("/assessments", status_code=status.HTTP_201_CREATED)
def teacher_create_assessment(payload: dict, teacher: User = Depends(require_role("teacher", "admin")), db: Session = Depends(get_db)):
    a = Assessment(
        creator_id=teacher.id,
        classroom_id=payload.get("classroom_id"),
        title=payload["title"].strip(),
        subject=payload.get("subject", "Data Structures"),
        difficulty=payload.get("difficulty", "intermediate"),
        duration_minutes=int(payload.get("duration_minutes", 20)),
        assessment_type="classroom",
        published=bool(payload.get("published", True)),
    )
    db.add(a)
    db.flush()
    for q in payload.get("questions", []):
        db.add(Question(
            assessment_id=a.id,
            question_type=q.get("question_type", "mcq"),
            prompt=q["prompt"],
            options=q.get("options", []),
            answer_key=q.get("answer_key", ""),
            explanation=q.get("explanation", ""),
        ))
    db.commit()
    return {"id": a.id, "title": a.title}


# ---------- Content Library ----------
@router.get("/content")
def list_content(teacher: User = Depends(require_role("teacher", "admin")), db: Session = Depends(get_db)):
    docs = db.query(Document).filter(Document.owner_id == teacher.id).order_by(Document.created_at.desc()).all()
    return [
        {
            "id": d.id,
            "title": d.title,
            "filename": d.filename,
            "summary": d.summary,
            "extracted_topics": d.extracted_topics or [],
            "published": d.published,
            "classroom_id": d.classroom_id,
            "created_at": d.created_at.strftime("%Y-%m-%d"),
        }
        for d in docs
    ]


# ---------- Reports CSV Export ----------
@router.get("/reports/csv")
def export_classroom_csv(class_id: str | None = None, teacher: User = Depends(require_role("teacher", "admin")), db: Session = Depends(get_db)):
    classes = _teacher_classrooms(db, teacher)
    if class_id:
        classes = [c for c in classes if c.id == class_id]
    buf = io.StringIO()
    writer = csv.writer(buf)
    writer.writerow(["Classroom", "Student Name", "Email", "Concept", "Mastery %", "Status", "Evidence Count"])
    for cl in classes:
        enrolls = db.query(Enrollment).filter(Enrollment.classroom_id == cl.id).all()
        concepts = db.query(Concept).filter(Concept.subject == cl.subject).all()
        for e in enrolls:
            u = db.query(User).filter(User.id == e.student_id).first()
            if not u:
                continue
            for c in concepts:
                m = db.query(LearnerMastery).filter(LearnerMastery.student_id == u.id, LearnerMastery.concept_id == c.id).first()
                writer.writerow([
                    cl.name,
                    u.full_name,
                    u.email,
                    c.name,
                    round((m.p_mastery if m else 0.15) * 100, 1),
                    m.status if m else "not_started",
                    m.evidence_count if m else 0,
                ])
    return FastAPIResponse(
        content=buf.getvalue(),
        media_type="text/csv",
        headers={"Content-Disposition": 'attachment; filename="aether_classroom_report.csv"'},
    )
