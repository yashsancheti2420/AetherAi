from __future__ import annotations

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.database.models import Classroom, Enrollment, User


def assert_classroom_owner(db: Session, classroom_id: str, teacher: User) -> Classroom:
    classroom = db.query(Classroom).filter(Classroom.id == classroom_id).first()
    if not classroom:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Classroom not found.")
    if teacher.role != "admin" and classroom.teacher_id != teacher.id:
        # Return 404 to avoid leaking resource existence across tenants
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Classroom not found.")
    return classroom


def assert_classroom_member(db: Session, classroom_id: str, user: User) -> Classroom:
    classroom = db.query(Classroom).filter(Classroom.id == classroom_id).first()
    if not classroom:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Classroom not found.")
    if user.role == "admin" or classroom.teacher_id == user.id:
        return classroom
    enrollment = (
        db.query(Enrollment)
        .filter(Enrollment.classroom_id == classroom_id, Enrollment.student_id == user.id, Enrollment.status == "active")
        .first()
    )
    if not enrollment:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Classroom not found.")
    return classroom


def assert_teacher_can_view_student(db: Session, classroom_id: str, student_id: str, teacher: User) -> Classroom:
    classroom = assert_classroom_owner(db, classroom_id, teacher)
    enrollment = (
        db.query(Enrollment)
        .filter(Enrollment.classroom_id == classroom_id, Enrollment.student_id == student_id, Enrollment.status == "active")
        .first()
    )
    if not enrollment:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Student is not enrolled in this classroom.")
    return classroom
