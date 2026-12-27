from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.database.database import get_db
from app.database.models import AuditLog, Classroom, Enrollment, StudentProfile, TeacherProfile, User
from app.security.auth import create_access_token, get_current_user, hash_password, verify_password

router = APIRouter(prefix="/auth", tags=["auth"])


class LoginRequest(BaseModel):
    email: str
    password: str
    expected_role: str | None = None


class StudentRegisterRequest(BaseModel):
    full_name: str = Field(min_length=2, max_length=120)
    email: str
    password: str = Field(min_length=6)
    education_level: str = "University"
    institution_name: str = ""
    preferred_language: str = "English"
    learning_interests: list[str] = Field(default_factory=list)


class TeacherRegisterRequest(BaseModel):
    full_name: str = Field(min_length=2, max_length=120)
    email: str
    password: str = Field(min_length=6)
    institution_name: str = "Independent Educator"
    department: str = "General"
    teaching_subjects: list[str] = Field(default_factory=list)
    designation: str = "Educator"


class OnboardingRequest(BaseModel):
    join_code: str | None = None
    skip_classroom: bool = False
    daily_goal_minutes: int = 60


def _serialize_user(db: Session, user: User) -> dict:
    data: dict = {
        "id": user.id,
        "email": user.email,
        "full_name": user.full_name,
        "role": user.role,
        "status": user.status,
        "preferred_language": user.preferred_language,
        "theme": user.theme,
    }
    if user.role == "student":
        sp = db.query(StudentProfile).filter(StudentProfile.user_id == user.id).first()
        if sp:
            data["profile"] = {
                "education_level": sp.education_level,
                "institution_name": sp.institution_name,
                "learning_interests": sp.learning_interests or [],
                "onboarding_completed": sp.onboarding_completed,
                "streak_days": sp.streak_days,
                "daily_goal_minutes": sp.daily_goal_minutes,
                "share_classroom_analytics": sp.share_classroom_analytics,
                "share_private_goals": sp.share_private_goals,
            }
    elif user.role == "teacher":
        tp = db.query(TeacherProfile).filter(TeacherProfile.user_id == user.id).first()
        if tp:
            data["profile"] = {
                "institution_name": tp.institution_name,
                "department": tp.department,
                "teaching_subjects": tp.teaching_subjects or [],
                "designation": tp.designation,
            }
    return data


@router.post("/login")
def login(body: LoginRequest, db: Session = Depends(get_db)):
    email = body.email.strip().lower()
    user = db.query(User).filter(User.email == email).first()
    if not user or not verify_password(body.password, user.password_hash):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid email or password.")
    if user.status != "active":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="This account is suspended. Reactivate it from the Admin portal or contact an administrator.",
        )
    if body.expected_role and user.role != body.expected_role and user.role != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=f"This account belongs to the {user.role} portal. Please sign in through /{user.role}/login.",
        )
    token = create_access_token(user.id, user.role, user.email)
    db.add(AuditLog(actor_id=user.id, action="USER_LOGIN", target=user.email, details={"role": user.role}))
    db.commit()
    return {"access_token": token, "token_type": "bearer", "user": _serialize_user(db, user)}


@router.post("/register/student", status_code=status.HTTP_201_CREATED)
def register_student(body: StudentRegisterRequest, db: Session = Depends(get_db)):
    email = body.email.strip().lower()
    if db.query(User).filter(User.email == email).first():
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="An account with this email already exists.")
    user = User(
        email=email,
        password_hash=hash_password(body.password),
        full_name=body.full_name.strip(),
        role="student",
        preferred_language=body.preferred_language,
    )
    db.add(user)
    db.flush()
    db.add(
        StudentProfile(
            user_id=user.id,
            education_level=body.education_level,
            institution_name=body.institution_name,
            learning_interests=body.learning_interests,
            onboarding_completed=False,
            streak_days=1,
        )
    )
    db.add(AuditLog(actor_id=user.id, action="STUDENT_REGISTERED", target=email, details={}))
    db.commit()
    token = create_access_token(user.id, user.role, user.email)
    return {"access_token": token, "token_type": "bearer", "user": _serialize_user(db, user)}


@router.post("/register/teacher", status_code=status.HTTP_201_CREATED)
def register_teacher(body: TeacherRegisterRequest, db: Session = Depends(get_db)):
    email = body.email.strip().lower()
    if db.query(User).filter(User.email == email).first():
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="An account with this email already exists.")
    user = User(
        email=email,
        password_hash=hash_password(body.password),
        full_name=body.full_name.strip(),
        role="teacher",
    )
    db.add(user)
    db.flush()
    db.add(
        TeacherProfile(
            user_id=user.id,
            institution_name=body.institution_name,
            department=body.department,
            teaching_subjects=body.teaching_subjects,
            designation=body.designation,
        )
    )
    db.add(AuditLog(actor_id=user.id, action="TEACHER_REGISTERED", target=email, details={}))
    db.commit()
    token = create_access_token(user.id, user.role, user.email)
    return {"access_token": token, "token_type": "bearer", "user": _serialize_user(db, user)}


@router.get("/me")
def get_me(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return _serialize_user(db, user)


@router.post("/onboarding")
def complete_onboarding(
    body: OnboardingRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if user.role != "student":
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Onboarding applies to student accounts.")
    sp = db.query(StudentProfile).filter(StudentProfile.user_id == user.id).first()
    joined_class = None
    if body.join_code and not body.skip_classroom:
        code = body.join_code.strip().upper()
        classroom = db.query(Classroom).filter(Classroom.join_code == code).first()
        if not classroom:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="That classroom code isn't valid.")
        exists = db.query(Enrollment).filter(Enrollment.classroom_id == classroom.id, Enrollment.student_id == user.id).first()
        if not exists:
            db.add(Enrollment(classroom_id=classroom.id, student_id=user.id, status="active"))
        joined_class = {"id": classroom.id, "name": classroom.name}
    if sp:
        sp.onboarding_completed = True
        sp.daily_goal_minutes = max(15, min(360, body.daily_goal_minutes))
    db.commit()
    return {"ok": True, "joined_classroom": joined_class, "user": _serialize_user(db, user)}


class ChangePasswordRequest(BaseModel):
    current_password: str
    new_password: str = Field(min_length=6)


@router.post("/change-password")
def change_password(
    body: ChangePasswordRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if not verify_password(body.current_password, user.password_hash):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Current password is incorrect.")
    user.password_hash = hash_password(body.new_password)
    db.add(AuditLog(actor_id=user.id, action="PASSWORD_CHANGED", target=user.email, details={}))
    db.commit()
    return {"ok": True, "message": "Password updated successfully."}

