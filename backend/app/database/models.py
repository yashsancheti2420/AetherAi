from __future__ import annotations

import uuid
from datetime import datetime, timezone
from sqlalchemy import (
    Boolean,
    Column,
    DateTime,
    Float,
    ForeignKey,
    Index,
    Integer,
    JSON,
    String,
    Text,
    UniqueConstraint,
)
from sqlalchemy.orm import relationship

from app.database.database import Base


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


def new_id() -> str:
    return str(uuid.uuid4())


class User(Base):
    __tablename__ = "users"

    id = Column(String(36), primary_key=True, default=new_id)
    email = Column(String(255), unique=True, index=True, nullable=False)
    password_hash = Column(String(255), nullable=False)
    full_name = Column(String(255), nullable=False)
    role = Column(String(32), nullable=False, index=True)  # student | teacher | admin
    status = Column(String(32), nullable=False, default="active")
    email_verified = Column(Boolean, nullable=False, default=True)
    preferred_language = Column(String(32), nullable=False, default="English")
    theme = Column(String(16), nullable=False, default="dark")
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    student_profile = relationship("StudentProfile", back_populates="user", uselist=False, cascade="all, delete-orphan")
    teacher_profile = relationship("TeacherProfile", back_populates="user", uselist=False, cascade="all, delete-orphan")


class StudentProfile(Base):
    __tablename__ = "student_profiles"

    user_id = Column(String(36), ForeignKey("users.id", ondelete="CASCADE"), primary_key=True)
    education_level = Column(String(64), default="University")
    institution_name = Column(String(255), default="")
    learning_interests = Column(JSON, default=list)
    onboarding_completed = Column(Boolean, default=False)
    streak_days = Column(Integer, default=0)
    daily_goal_minutes = Column(Integer, default=60)
    share_classroom_analytics = Column(Boolean, default=True)
    share_private_goals = Column(Boolean, default=False)  # Always false by default (privacy)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    user = relationship("User", back_populates="student_profile")


class TeacherProfile(Base):
    __tablename__ = "teacher_profiles"

    user_id = Column(String(36), ForeignKey("users.id", ondelete="CASCADE"), primary_key=True)
    institution_name = Column(String(255), default="Independent Educator")
    department = Column(String(128), default="Computer Science")
    teaching_subjects = Column(JSON, default=list)
    designation = Column(String(128), default="Educator")
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    user = relationship("User", back_populates="teacher_profile")


class Institution(Base):
    __tablename__ = "institutions"

    id = Column(String(36), primary_key=True, default=new_id)
    name = Column(String(255), nullable=False)
    institution_type = Column(String(64), default="university")
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)


class Membership(Base):
    __tablename__ = "memberships"
    __table_args__ = (UniqueConstraint("user_id", "institution_id", name="uq_membership_user_inst"),)

    id = Column(String(36), primary_key=True, default=new_id)
    user_id = Column(String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    institution_id = Column(String(36), ForeignKey("institutions.id", ondelete="CASCADE"), nullable=False, index=True)
    role = Column(String(32), nullable=False, default="member")
    status = Column(String(32), nullable=False, default="active")
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)


class Classroom(Base):
    __tablename__ = "classrooms"

    id = Column(String(36), primary_key=True, default=new_id)
    teacher_id = Column(String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    institution_id = Column(String(36), ForeignKey("institutions.id", ondelete="SET NULL"), nullable=True)
    name = Column(String(255), nullable=False)
    subject = Column(String(128), nullable=False)
    academic_level = Column(String(64), default="Undergraduate")
    description = Column(Text, default="")
    curriculum_summary = Column(Text, default="")
    academic_year = Column(String(32), default="2026-27")
    join_code = Column(String(16), unique=True, index=True, nullable=False)
    join_code_hash = Column(String(128), nullable=False)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)


class Enrollment(Base):
    __tablename__ = "enrollments"
    __table_args__ = (UniqueConstraint("classroom_id", "student_id", name="uq_enrollment_class_student"),)

    id = Column(String(36), primary_key=True, default=new_id)
    classroom_id = Column(String(36), ForeignKey("classrooms.id", ondelete="CASCADE"), nullable=False, index=True)
    student_id = Column(String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    status = Column(String(32), nullable=False, default="active")
    enrolled_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)


class Concept(Base):
    __tablename__ = "concepts"

    id = Column(String(36), primary_key=True, default=new_id)
    slug = Column(String(128), index=True, nullable=False)
    name = Column(String(255), nullable=False)
    subject = Column(String(128), nullable=False, index=True)
    description = Column(Text, default="")
    difficulty = Column(Float, default=0.5)  # 0.0 - 1.0
    estimated_minutes = Column(Integer, default=25)
    owner_scope = Column(String(64), default="global")  # global | user:<id> | class:<id>
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)


class KnowledgeEdge(Base):
    __tablename__ = "knowledge_edges"
    __table_args__ = (UniqueConstraint("from_concept_id", "to_concept_id", name="uq_edge_from_to"),)

    id = Column(String(36), primary_key=True, default=new_id)
    from_concept_id = Column(String(36), ForeignKey("concepts.id", ondelete="CASCADE"), nullable=False, index=True)
    to_concept_id = Column(String(36), ForeignKey("concepts.id", ondelete="CASCADE"), nullable=False, index=True)
    edge_type = Column(String(32), default="prerequisite")  # prerequisite | related | cross_subject
    confidence = Column(Float, default=0.9)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)


class LearningPath(Base):
    __tablename__ = "learning_paths"

    id = Column(String(36), primary_key=True, default=new_id)
    student_id = Column(String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    classroom_id = Column(String(36), ForeignKey("classrooms.id", ondelete="SET NULL"), nullable=True, index=True)
    title = Column(String(255), nullable=False)
    subject = Column(String(128), nullable=False)
    mode = Column(String(32), nullable=False, default="goal")  # goal | curriculum
    goal = Column(Text, default="")
    current_level = Column(String(64), default="Beginner")
    target_level = Column(String(64), default="Intermediate")
    daily_minutes = Column(Integer, default=45)
    target_date = Column(String(32), default="")
    language = Column(String(32), default="English")
    status = Column(String(32), default="active")  # draft | active | paused | completed | archived
    is_private = Column(Boolean, default=True)  # Independent paths stay private from teachers
    progress = Column(Float, default=0.0)
    current_chapter = Column(String(255), default="")
    last_accessed_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)


class Curriculum(Base):
    __tablename__ = "curricula"

    id = Column(String(36), primary_key=True, default=new_id)
    learning_path_id = Column(String(36), ForeignKey("learning_paths.id", ondelete="CASCADE"), nullable=True, index=True)
    classroom_id = Column(String(36), ForeignKey("classrooms.id", ondelete="CASCADE"), nullable=True, index=True)
    structure = Column(JSON, default=list)  # [{chapter, topics: [{concept_id, title, summary, completed, status}]}]
    confirmed_at = Column(DateTime(timezone=True), nullable=True)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)


class LearnerMastery(Base):
    __tablename__ = "learner_mastery"
    __table_args__ = (
        UniqueConstraint("student_id", "concept_id", name="uq_mastery_student_concept"),
        Index("ix_mastery_student", "student_id"),
    )

    id = Column(String(36), primary_key=True, default=new_id)
    student_id = Column(String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    concept_id = Column(String(36), ForeignKey("concepts.id", ondelete="CASCADE"), nullable=False, index=True)
    p_mastery = Column(Float, nullable=False, default=0.15)  # Bayesian Knowledge Tracing posterior
    p_learn = Column(Float, nullable=False, default=0.18)
    p_slip = Column(Float, nullable=False, default=0.12)
    p_guess = Column(Float, nullable=False, default=0.22)
    evidence_count = Column(Integer, nullable=False, default=0)
    self_reported_understood = Column(Boolean, nullable=False, default=False)  # Never sets mastery!
    marked_for_revision = Column(Boolean, nullable=False, default=False)
    status = Column(String(32), nullable=False, default="not_started")  # not_started | in_progress | needs_work | mastered
    stability_days = Column(Float, nullable=False, default=2.0)
    last_practiced_at = Column(DateTime(timezone=True), nullable=True)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)


class MasteryHistory(Base):
    __tablename__ = "mastery_history"

    id = Column(String(36), primary_key=True, default=new_id)
    student_id = Column(String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    concept_id = Column(String(36), ForeignKey("concepts.id", ondelete="CASCADE"), nullable=False, index=True)
    p_before = Column(Float, nullable=False)
    p_after = Column(Float, nullable=False)
    reason = Column(String(128), nullable=False)  # assessment | revision | diagnostic | misconception_check
    recorded_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)


class Document(Base):
    __tablename__ = "documents"

    id = Column(String(36), primary_key=True, default=new_id)
    owner_id = Column(String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    classroom_id = Column(String(36), ForeignKey("classrooms.id", ondelete="SET NULL"), nullable=True, index=True)
    title = Column(String(255), nullable=False)
    filename = Column(String(255), nullable=False)
    content_type = Column(String(128), default="text/plain")
    summary = Column(Text, default="")
    extracted_topics = Column(JSON, default=list)
    status = Column(String(32), default="processed")
    published = Column(Boolean, default=False)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)


class DocumentChunk(Base):
    __tablename__ = "document_chunks"

    id = Column(String(36), primary_key=True, default=new_id)
    document_id = Column(String(36), ForeignKey("documents.id", ondelete="CASCADE"), nullable=False, index=True)
    chunk_index = Column(Integer, nullable=False)
    page_number = Column(Integer, default=1)
    text = Column(Text, nullable=False)
    tokens_json = Column(JSON, default=dict)  # Lightweight term frequency map for deterministic RAG


class Assessment(Base):
    __tablename__ = "assessments"

    id = Column(String(36), primary_key=True, default=new_id)
    creator_id = Column(String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    classroom_id = Column(String(36), ForeignKey("classrooms.id", ondelete="SET NULL"), nullable=True, index=True)
    learning_path_id = Column(String(36), ForeignKey("learning_paths.id", ondelete="SET NULL"), nullable=True)
    title = Column(String(255), nullable=False)
    subject = Column(String(128), nullable=False)
    chapter = Column(String(128), default="All Topics")
    assessment_type = Column(String(32), default="adaptive")  # diagnostic | adaptive | classroom | revision
    difficulty = Column(String(32), default="intermediate")
    duration_minutes = Column(Integer, default=20)
    published = Column(Boolean, default=True)
    scheduled_for = Column(String(64), default="")
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)


class Question(Base):
    __tablename__ = "questions"

    id = Column(String(36), primary_key=True, default=new_id)
    assessment_id = Column(String(36), ForeignKey("assessments.id", ondelete="CASCADE"), nullable=False, index=True)
    concept_id = Column(String(36), ForeignKey("concepts.id", ondelete="SET NULL"), nullable=True, index=True)
    question_type = Column(String(32), nullable=False, default="mcq")  # mcq | true_false | short_answer | coding | math
    prompt = Column(Text, nullable=False)
    options = Column(JSON, default=list)
    answer_key = Column(Text, nullable=False)
    explanation = Column(Text, default="")
    hint = Column(Text, default="")
    misconception_tags = Column(JSON, default=dict)  # wrong_option -> misconception label
    difficulty = Column(Float, default=0.5)
    points = Column(Float, default=1.0)


class Attempt(Base):
    __tablename__ = "attempts"

    id = Column(String(36), primary_key=True, default=new_id)
    assessment_id = Column(String(36), ForeignKey("assessments.id", ondelete="CASCADE"), nullable=False, index=True)
    student_id = Column(String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    status = Column(String(32), default="in_progress")  # in_progress | submitted
    score = Column(Float, nullable=True)
    max_score = Column(Float, default=0.0)
    summary_json = Column(JSON, default=dict)
    started_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    submitted_at = Column(DateTime(timezone=True), nullable=True)


class Response(Base):
    __tablename__ = "responses"

    id = Column(String(36), primary_key=True, default=new_id)
    attempt_id = Column(String(36), ForeignKey("attempts.id", ondelete="CASCADE"), nullable=False, index=True)
    question_id = Column(String(36), ForeignKey("questions.id", ondelete="CASCADE"), nullable=False, index=True)
    answer = Column(Text, default="")
    is_correct = Column(Boolean, nullable=True)
    score = Column(Float, default=0.0)
    grader = Column(String(32), default="deterministic")  # deterministic | rubric | teacher
    feedback = Column(Text, default="")
    flagged = Column(Boolean, default=False)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)


class MisconceptionEvent(Base):
    __tablename__ = "misconception_events"

    id = Column(String(36), primary_key=True, default=new_id)
    student_id = Column(String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    concept_id = Column(String(36), ForeignKey("concepts.id", ondelete="SET NULL"), nullable=True, index=True)
    classroom_id = Column(String(36), ForeignKey("classrooms.id", ondelete="SET NULL"), nullable=True, index=True)
    error_category = Column(String(64), nullable=False)  # conceptual | calculation | implementation | careless | insufficient
    hypothesis = Column(Text, nullable=False)
    evidence = Column(JSON, default=dict)
    status = Column(String(32), default="open")  # open | investigating | resolved
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)


class RevisionItem(Base):
    __tablename__ = "revision_items"
    __table_args__ = (Index("ix_revision_student_due", "student_id", "due_at"),)

    id = Column(String(36), primary_key=True, default=new_id)
    student_id = Column(String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    concept_id = Column(String(36), ForeignKey("concepts.id", ondelete="CASCADE"), nullable=False, index=True)
    due_at = Column(DateTime(timezone=True), nullable=False)
    interval_days = Column(Float, default=1.0)
    ease_factor = Column(Float, default=2.5)
    repetitions = Column(Integer, default=0)
    recall_probability = Column(Float, default=0.72)
    last_score = Column(Float, nullable=True)
    status = Column(String(32), default="due")  # due | overdue | scheduled | completed
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)


class Assignment(Base):
    __tablename__ = "assignments"

    id = Column(String(36), primary_key=True, default=new_id)
    classroom_id = Column(String(36), ForeignKey("classrooms.id", ondelete="CASCADE"), nullable=False, index=True)
    teacher_id = Column(String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    concept_id = Column(String(36), ForeignKey("concepts.id", ondelete="SET NULL"), nullable=True)
    title = Column(String(255), nullable=False)
    description = Column(Text, default="")
    subject = Column(String(128), default="General")
    tasks = Column(JSON, default=list)
    due_at = Column(String(64), default="")
    max_marks = Column(Float, default=100.0)
    submission_format = Column(String(64), default="Text / Code")
    status = Column(String(32), default="published")  # draft | published
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)


class Submission(Base):
    __tablename__ = "submissions"

    id = Column(String(36), primary_key=True, default=new_id)
    assignment_id = Column(String(36), ForeignKey("assignments.id", ondelete="CASCADE"), nullable=False, index=True)
    student_id = Column(String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    content = Column(Text, default="")
    marks = Column(Float, nullable=True)
    ai_suggestion = Column(JSON, default=dict)
    teacher_feedback = Column(Text, default="")
    reviewed_by = Column(String(36), ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    status = Column(String(32), default="submitted")  # submitted | reviewed | returned
    submitted_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)


class LessonPlan(Base):
    __tablename__ = "lesson_plans"

    id = Column(String(36), primary_key=True, default=new_id)
    teacher_id = Column(String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    classroom_id = Column(String(36), ForeignKey("classrooms.id", ondelete="SET NULL"), nullable=True)
    subject = Column(String(128), nullable=False)
    topic = Column(String(255), nullable=False)
    class_level = Column(String(64), default="Undergraduate")
    duration_minutes = Column(Integer, default=60)
    approach = Column(String(64), default="Interactive & Problem-Based")
    objectives = Column(JSON, default=list)
    sections = Column(JSON, default=list)
    status = Column(String(32), default="draft")  # draft | published
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)


class TutorThread(Base):
    __tablename__ = "tutor_threads"

    id = Column(String(36), primary_key=True, default=new_id)
    student_id = Column(String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    learning_path_id = Column(String(36), ForeignKey("learning_paths.id", ondelete="SET NULL"), nullable=True)
    title = Column(String(255), default="New tutoring session")
    active_concept_id = Column(String(36), ForeignKey("concepts.id", ondelete="SET NULL"), nullable=True)
    is_private = Column(Boolean, default=True)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)


class TutorMessage(Base):
    __tablename__ = "tutor_messages"

    id = Column(String(36), primary_key=True, default=new_id)
    thread_id = Column(String(36), ForeignKey("tutor_threads.id", ondelete="CASCADE"), nullable=False, index=True)
    sender = Column(String(16), nullable=False)  # student | aether
    content = Column(Text, nullable=False)
    metadata_json = Column(JSON, default=dict)  # detected_prereqs, agent_trace, detour_topic
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)


class Simulation(Base):
    __tablename__ = "simulations"

    id = Column(String(36), primary_key=True, default=new_id)
    student_id = Column(String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    name = Column(String(255), nullable=False)
    inputs_json = Column(JSON, default=dict)
    results_json = Column(JSON, default=dict)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)


class AgentRun(Base):
    __tablename__ = "agent_runs"

    id = Column(String(36), primary_key=True, default=new_id)
    user_id = Column(String(36), ForeignKey("users.id", ondelete="SET NULL"), nullable=True, index=True)
    workflow = Column(String(128), nullable=False)
    status = Column(String(32), default="completed")
    model = Column(String(128), default="aether-deterministic-v1")
    steps_json = Column(JSON, default=list)
    tokens_used = Column(Integer, default=0)
    duration_ms = Column(Integer, default=0)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)


class Notification(Base):
    __tablename__ = "notifications"

    id = Column(String(36), primary_key=True, default=new_id)
    user_id = Column(String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    title = Column(String(255), nullable=False)
    message = Column(Text, default="")
    category = Column(String(64), default="info")
    link = Column(String(255), default="")
    is_read = Column(Boolean, default=False)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)


class AuditLog(Base):
    __tablename__ = "audit_logs"

    id = Column(String(36), primary_key=True, default=new_id)
    actor_id = Column(String(36), ForeignKey("users.id", ondelete="SET NULL"), nullable=True, index=True)
    action = Column(String(128), nullable=False)
    target = Column(String(255), default="")
    details = Column(JSON, default=dict)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
