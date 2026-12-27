from __future__ import annotations

from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, UploadFile, status
from sqlalchemy.orm import Session

from app.database.database import get_db
from app.database.models import (
    AgentRun,
    Assessment,
    Assignment,
    AuditLog,
    Classroom,
    Concept,
    Document,
    DocumentChunk,
    Institution,
    LearningPath,
    Notification,
    User,
)
from app.knowledge.document_parser import chunk_pages, extract_text_from_bytes, extract_topics_from_text
from app.security.auth import get_current_user, require_role

router = APIRouter(tags=["common"])


@router.get("/health")
def health():
    return {"status": "ok", "service": "aether-ai-api"}


@router.get("/notifications")
def list_notifications(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    rows = db.query(Notification).filter(Notification.user_id == user.id).order_by(Notification.created_at.desc()).limit(20).all()
    return [
        {
            "id": n.id,
            "title": n.title,
            "message": n.message,
            "category": n.category,
            "link": n.link,
            "is_read": n.is_read,
            "created_at": n.created_at.strftime("%Y-%m-%d"),
        }
        for n in rows
    ]


@router.post("/notifications/{notif_id}/read")
def mark_notification_read(notif_id: str, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    n = db.query(Notification).filter(Notification.id == notif_id, Notification.user_id == user.id).first()
    if n:
        n.is_read = True
        db.commit()
    return {"ok": True}


@router.post("/notifications/read-all")
def mark_all_read(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    db.query(Notification).filter(Notification.user_id == user.id).update({"is_read": True})
    db.commit()
    return {"ok": True}


@router.get("/search")
def global_search(q: str = Query(""), user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    term = q.strip().lower()
    if len(term) < 2:
        return {"results": []}
    results = []
    for c in db.query(Concept).all():
        if term in c.name.lower() or term in c.subject.lower():
            results.append({"type": "Concept", "title": c.name, "subtitle": c.subject, "href": "/student/knowledge-graph" if user.role == "student" else "/teacher/intelligence"})
    if user.role == "student":
        for p in db.query(LearningPath).filter(LearningPath.student_id == user.id).all():
            if term in p.title.lower():
                results.append({"type": "Learning Path", "title": p.title, "subtitle": p.subject, "href": f"/student/learning/{p.id}"})
        for a in db.query(Assessment).filter(Assessment.published == True).all():  # noqa: E712
            if term in a.title.lower():
                results.append({"type": "Assessment", "title": a.title, "subtitle": a.subject, "href": "/student/assessments"})
    else:
        for cl in db.query(Classroom).filter(Classroom.teacher_id == user.id).all():
            if term in cl.name.lower() or term in cl.subject.lower():
                results.append({"type": "Classroom", "title": cl.name, "subtitle": cl.subject, "href": f"/teacher/classrooms/{cl.id}"})
        for a in db.query(Assignment).filter(Assignment.teacher_id == user.id).all():
            if term in a.title.lower():
                results.append({"type": "Assignment", "title": a.title, "subtitle": a.subject, "href": "/teacher/assignments"})
    return {"results": results[:12]}


@router.post("/documents/upload", status_code=status.HTTP_201_CREATED)
async def upload_document(
    file: UploadFile = File(...),
    title: str = Form(""),
    classroom_id: str | None = Form(None),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    data = await file.read()
    if len(data) > 10 * 1024 * 1024:
        raise HTTPException(status_code=413, detail="File exceeds the 10 MB upload limit.")
    pages = extract_text_from_bytes(file.filename or "upload.txt", data)
    full_text = "\n".join(text for _, text in pages)
    doc_title = title.strip() or (file.filename or "Uploaded Document")
    chapters = extract_topics_from_text(full_text, doc_title)
    topic_names = [t["title"] for ch in chapters for t in ch.get("topics", [])][:10]

    doc = Document(
        owner_id=user.id,
        classroom_id=classroom_id if classroom_id else None,
        title=doc_title,
        filename=file.filename or "upload.txt",
        content_type=file.content_type or "text/plain",
        summary=(full_text[:320] + "...") if len(full_text) > 320 else full_text,
        extracted_topics=topic_names,
        status="processed",
        published=bool(classroom_id),
    )
    db.add(doc)
    db.flush()
    chunks = chunk_pages(pages)
    for ch in chunks:
        db.add(DocumentChunk(document_id=doc.id, **ch))
    db.commit()
    return {
        "id": doc.id,
        "title": doc.title,
        "filename": doc.filename,
        "chunks_created": len(chunks),
        "extracted_topics": topic_names,
        "chapters": chapters,
        "summary": doc.summary,
    }


@router.get("/admin/overview")
def admin_overview(_admin: User = Depends(require_role("admin")), db: Session = Depends(get_db)):
    users = db.query(User).order_by(User.created_at.desc()).all()
    insts = db.query(Institution).all()
    logs = db.query(AuditLog).order_by(AuditLog.created_at.desc()).limit(25).all()
    runs = db.query(AgentRun).order_by(AgentRun.created_at.desc()).limit(15).all()
    return {
        "metrics": {
            "total_users": len(users),
            "students": sum(1 for u in users if u.role == "student"),
            "teachers": sum(1 for u in users if u.role == "teacher"),
            "institutions": len(insts),
            "classrooms": db.query(Classroom).count(),
            "agent_runs": db.query(AgentRun).count(),
        },
        "users": [{"id": u.id, "full_name": u.full_name, "email": u.email, "role": u.role, "status": u.status} for u in users],
        "institutions": [{"id": i.id, "name": i.name, "type": i.institution_type} for i in insts],
        "audit_logs": [{"id": l.id, "action": l.action, "target": l.target, "created_at": l.created_at.strftime("%Y-%m-%d %H:%M")} for l in logs],
        "agent_runs": [{"id": r.id, "workflow": r.workflow, "model": r.model, "duration_ms": r.duration_ms} for r in runs],
    }


@router.patch("/admin/users/{user_id}/status")
def admin_toggle_user_status(user_id: str, payload: dict, admin: User = Depends(require_role("admin")), db: Session = Depends(get_db)):
    target = db.query(User).filter(User.id == user_id).first()
    if not target:
        raise HTTPException(status_code=404, detail="User not found.")
    if target.id == admin.id:
        raise HTTPException(status_code=400, detail="You cannot suspend your own admin account.")
    new_status = payload.get("status", "active")
    if new_status not in ("active", "suspended"):
        raise HTTPException(status_code=400, detail="Invalid status.")
    target.status = new_status
    db.add(AuditLog(actor_id=admin.id, action=f"USER_{new_status.upper()}", target=target.email, details={}))
    db.commit()
    return {"ok": True, "status": target.status}


@router.post("/admin/institutions", status_code=status.HTTP_201_CREATED)
def admin_create_institution(payload: dict, admin: User = Depends(require_role("admin")), db: Session = Depends(get_db)):
    name = (payload.get("name") or "").strip()
    if not name:
        raise HTTPException(status_code=400, detail="Institution name is required.")
    inst = Institution(name=name, institution_type=payload.get("institution_type", "university"))
    db.add(inst)
    db.add(AuditLog(actor_id=admin.id, action="INSTITUTION_CREATED", target=name, details={}))
    db.commit()
    return {"id": inst.id, "name": inst.name, "type": inst.institution_type}
