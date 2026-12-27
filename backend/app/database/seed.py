from __future__ import annotations

from datetime import datetime, timedelta, timezone
import uuid
from sqlalchemy.orm import Session

from app.database.models import (
    Assessment,
    Assignment,
    AuditLog,
    Classroom,
    Concept,
    Curriculum,
    Document,
    DocumentChunk,
    Enrollment,
    Institution,
    KnowledgeEdge,
    LearnerMastery,
    LearningPath,
    LessonPlan,
    MasteryHistory,
    Membership,
    MisconceptionEvent,
    Notification,
    Question,
    RevisionItem,
    Simulation,
    StudentProfile,
    Submission,
    TeacherProfile,
    TutorMessage,
    TutorThread,
    User,
)
from app.intelligence.digital_twin import run_monte_carlo_simulation
from app.intelligence.mastery_engine import classify_status
from app.knowledge.document_parser import chunk_pages
from app.security.auth import hash_join_code, hash_password


def _now() -> datetime:
    return datetime.now(timezone.utc)


def _sid(key: str) -> str:
    """Deterministic UUID so every serverless instance seeds identical IDs."""
    return str(uuid.uuid5(uuid.NAMESPACE_URL, f"https://aether.ai/seed/{key}"))


def seed_database(db: Session) -> None:
    """Populate clean initial data once (idempotent)."""
    if db.query(User).first() is not None:
        return

    # Institution
    inst = Institution(id=_sid("inst:main"), name="Aether Institute of Technology", institution_type="university")
    db.add(inst)
    db.flush()

    # Exact configured accounts: 1 Student, 1 Teacher, 1 Admin (deterministic IDs!)
    student = User(
        id=_sid("user:student123@gmail.com"),
        email="student123@gmail.com",
        password_hash=hash_password("Studdent123!"),
        full_name="Student User",
        role="student",
        preferred_language="English",
    )
    teacher = User(
        id=_sid("user:teacher123@gmail.com"),
        email="teacher123@gmail.com",
        password_hash=hash_password("Teacher123!"),
        full_name="Teacher User",
        role="teacher",
    )
    admin = User(
        id=_sid("user:admin123@gmail.com"),
        email="admin123@gmail.com",
        password_hash=hash_password("Admin123!"),
        full_name="Admin User",
        role="admin",
    )
    db.add_all([student, teacher, admin])
    db.flush()

    db.add_all([
        StudentProfile(
            user_id=student.id,
            education_level="University",
            institution_name=inst.name,
            learning_interests=["Machine Learning", "Data Structures", "Mathematics"],
            onboarding_completed=True,
            streak_days=7,
            daily_goal_minutes=60,
        ),
        TeacherProfile(
            user_id=teacher.id,
            institution_name=inst.name,
            department="Computer Science",
            teaching_subjects=["Data Structures", "Machine Learning", "Algorithms"],
            designation="Associate Professor",
        ),
        Membership(user_id=teacher.id, institution_id=inst.id, role="educator", status="active"),
        Membership(user_id=student.id, institution_id=inst.id, role="student", status="active"),
    ])

    # Concepts (Cross-subject DAG)
    concept_specs = [
        ("functions", "Functions & Mappings", "Mathematics", "Input-output relationships, domain, range, and composition.", 0.25, 20),
        ("linear-algebra-vectors", "Linear Algebra Essentials", "Mathematics", "Vectors, dot products, matrices, and geometric transformations.", 0.45, 30),
        ("differentiation", "Differentiation & Derivatives", "Mathematics", "Instantaneous rates of change, slopes, power rule, and chain rule.", 0.58, 35),
        ("loss-functions", "Loss Functions", "Machine Learning", "Quantifying prediction error to guide optimization.", 0.52, 25),
        ("gradient-descent", "Gradient Descent", "Machine Learning", "Iterative parameter updates moving opposite the slope of a loss function.", 0.70, 40),
        ("linear-regression", "Linear Regression", "Machine Learning", "Fitting a linear predictor by minimizing squared error.", 0.55, 30),
        ("neural-networks", "Neural Networks", "Machine Learning", "Layered nonlinear representations trained iteratively.", 0.85, 50),
        ("python-basics", "Python Fundamentals", "Data Structures", "Variables, control flow, functions, and clean data manipulation.", 0.22, 20),
        ("arrays", "Arrays & Memory Layout", "Data Structures", "Contiguous memory indexing, iteration patterns, and fast random access.", 0.35, 25),
        ("pointers", "Pointers & References", "Data Structures", "Memory addresses, object references, aliasing, and safe updates.", 0.65, 35),
        ("linked-lists", "Linked Lists", "Data Structures", "Dynamic node chains, insertion and deletion order, and safe traversal.", 0.72, 40),
        ("recursion", "Recursion & Call Stack", "Data Structures", "Self-similar problem decomposition, base cases, and frame tracing.", 0.68, 35),
    ]
    concepts: dict[str, Concept] = {}
    for slug, name, subj, desc, diff, mins in concept_specs:
        c = Concept(id=_sid(f"concept:{slug}"), slug=slug, name=name, subject=subj, description=desc, difficulty=diff, estimated_minutes=mins)
        db.add(c)
        concepts[slug] = c
    db.flush()

    edge_specs = [
        ("functions", "differentiation", "prerequisite"),
        ("functions", "loss-functions", "prerequisite"),
        ("linear-algebra-vectors", "linear-regression", "prerequisite"),
        ("differentiation", "gradient-descent", "prerequisite"),
        ("loss-functions", "gradient-descent", "prerequisite"),
        ("gradient-descent", "linear-regression", "prerequisite"),
        ("linear-regression", "neural-networks", "prerequisite"),
        ("gradient-descent", "neural-networks", "prerequisite"),
        ("python-basics", "arrays", "prerequisite"),
        ("python-basics", "recursion", "prerequisite"),
        ("arrays", "pointers", "prerequisite"),
        ("pointers", "linked-lists", "prerequisite"),
        ("python-basics", "linear-regression", "cross_subject"),
    ]
    for src, dst, etype in edge_specs:
        db.add(KnowledgeEdge(from_concept_id=concepts[src].id, to_concept_id=concepts[dst].id, edge_type=etype, confidence=0.94))

    # Learner mastery state for the student account
    now = _now()
    student_mastery = {
        "python-basics": (0.91, 6, 18.0),
        "functions": (0.86, 5, 14.0),
        "arrays": (0.84, 5, 12.0),
        "linear-algebra-vectors": (0.72, 3, 6.0),
        "differentiation": (0.38, 3, 2.0),
        "loss-functions": (0.58, 2, 4.0),
        "gradient-descent": (0.44, 2, 2.5),
        "linear-regression": (0.28, 1, 2.0),
        "neural-networks": (0.14, 0, 2.0),
        "pointers": (0.36, 3, 2.0),
        "linked-lists": (0.31, 2, 1.5),
        "recursion": (0.52, 2, 3.0),
    }
    for slug, (pm, ev, stab) in student_mastery.items():
        db.add(
            LearnerMastery(
                student_id=student.id,
                concept_id=concepts[slug].id,
                p_mastery=pm,
                evidence_count=ev,
                status=classify_status(pm, ev),
                stability_days=stab,
                last_practiced_at=now - timedelta(days=2 if ev > 0 else 10),
            )
        )
        if ev > 0:
            db.add_all([
                MasteryHistory(student_id=student.id, concept_id=concepts[slug].id, p_before=max(0.12, round(pm - 0.19, 3)), p_after=max(0.15, round(pm - 0.08, 3)), reason="diagnostic", recorded_at=now - timedelta(days=12)),
                MasteryHistory(student_id=student.id, concept_id=concepts[slug].id, p_before=max(0.15, round(pm - 0.08, 3)), p_after=pm, reason="assessment", recorded_at=now - timedelta(days=3)),
            ])

    # Classrooms managed by the teacher
    ds_class = Classroom(
        id=_sid("class:ds-a"),
        teacher_id=teacher.id,
        institution_id=inst.id,
        name="Data Structures — Section A",
        subject="Data Structures",
        academic_level="Undergraduate · Sem 3",
        description="Memory-aware linear and dynamic data structures, recursion tracing, and algorithmic problem solving.",
        curriculum_summary="Arrays → Pointers & References → Linked Lists → Recursion & Call Stack",
        academic_year="2026-27",
        join_code="AETHER-DS1",
        join_code_hash=hash_join_code("AETHER-DS1"),
    )
    ml_class = Classroom(
        id=_sid("class:ml-studio"),
        teacher_id=teacher.id,
        institution_id=inst.id,
        name="Applied Machine Learning — Studio",
        subject="Machine Learning",
        academic_level="Undergraduate · Sem 5",
        description="Intuition-first optimization, linear models, and neural representations.",
        curriculum_summary="Linear Algebra → Differentiation → Gradient Descent → Neural Networks",
        academic_year="2026-27",
        join_code="AETHER-ML2",
        join_code_hash=hash_join_code("AETHER-ML2"),
    )
    db.add_all([ds_class, ml_class])
    db.flush()

    db.add(Enrollment(classroom_id=ds_class.id, student_id=student.id, status="active"))

    # Learning paths for the student
    ml_path = LearningPath(
        id=_sid("path:ml-mastery"),
        student_id=student.id,
        classroom_id=None,
        title="Machine Learning Mastery",
        subject="Machine Learning",
        mode="goal",
        goal="Understand Machine Learning from first principles and build neural models confidently.",
        current_level="Intermediate Python",
        target_level="Applied ML Builder",
        daily_minutes=60,
        target_date="2027-02-15",
        status="active",
        is_private=True,
        progress=44.0,
        current_chapter="Module 2: Optimization & Core Models",
        last_accessed_at=now - timedelta(hours=2),
    )
    ds_path = LearningPath(
        id=_sid("path:ds-a"),
        student_id=student.id,
        classroom_id=ds_class.id,
        title="Data Structures — Section A",
        subject="Data Structures",
        mode="curriculum",
        goal="Master the university Data Structures syllabus with strong pointer and recursion fluency.",
        current_level="Beginner",
        target_level="Exam Ready",
        daily_minutes=45,
        target_date="2027-03-01",
        status="active",
        is_private=False,
        progress=52.0,
        current_chapter="Unit 2: Dynamic Structures",
        last_accessed_at=now - timedelta(days=1),
    )
    db.add_all([ml_path, ds_path])
    db.flush()

    db.add_all([
        Curriculum(
            learning_path_id=ml_path.id,
            confirmed_at=now - timedelta(days=14),
            structure=[
                {
                    "chapter": "Module 1: Mathematical Foundations",
                    "topics": [
                        {"concept_id": concepts["functions"].id, "title": "Functions & Mappings", "summary": "Domain, range, and function composition."},
                        {"concept_id": concepts["linear-algebra-vectors"].id, "title": "Linear Algebra Essentials", "summary": "Vectors, dot products, and matrices."},
                        {"concept_id": concepts["differentiation"].id, "title": "Differentiation & Derivatives", "summary": "Slopes, power rule, and chain rule."},
                    ],
                },
                {
                    "chapter": "Module 2: Optimization & Core Models",
                    "topics": [
                        {"concept_id": concepts["loss-functions"].id, "title": "Loss Functions", "summary": "Measuring prediction error quantitatively."},
                        {"concept_id": concepts["gradient-descent"].id, "title": "Gradient Descent", "summary": "Descending the loss surface safely."},
                        {"concept_id": concepts["linear-regression"].id, "title": "Linear Regression", "summary": "Fitting lines by minimizing squared loss."},
                    ],
                },
                {
                    "chapter": "Module 3: Neural Architectures",
                    "topics": [
                        {"concept_id": concepts["neural-networks"].id, "title": "Neural Networks", "summary": "Layered representations and backpropagation."},
                    ],
                },
            ],
        ),
        Curriculum(
            learning_path_id=ds_path.id,
            classroom_id=ds_class.id,
            confirmed_at=now - timedelta(days=20),
            structure=[
                {
                    "chapter": "Unit 1: Memory & Contiguous Storage",
                    "topics": [
                        {"concept_id": concepts["python-basics"].id, "title": "Python Fundamentals", "summary": "Syntax, variables, and clean helpers."},
                        {"concept_id": concepts["arrays"].id, "title": "Arrays & Memory Layout", "summary": "Contiguous storage and indexing."},
                    ],
                },
                {
                    "chapter": "Unit 2: Dynamic Structures",
                    "topics": [
                        {"concept_id": concepts["pointers"].id, "title": "Pointers & References", "summary": "Addresses, aliasing, and safe updates."},
                        {"concept_id": concepts["linked-lists"].id, "title": "Linked Lists", "summary": "Node traversal, insertion, and deletion."},
                        {"concept_id": concepts["recursion"].id, "title": "Recursion & Call Stack", "summary": "Tracing recursive frames and base cases."},
                    ],
                },
            ],
        ),
    ])

    # Uploaded course material
    doc_text = (
        "Gradient Descent moves parameters opposite to the local derivative of the loss function. "
        "If the learning rate is too small, convergence takes many iterations. If the learning rate is too large, "
        "updates overshoot the minimum and can diverge. Differentiation and the chain rule are essential prerequisites. "
        "For linked lists, always connect the new node to the existing first node before updating the start reference, "
        "otherwise the remainder of the chain is lost."
    )
    doc = Document(
        owner_id=teacher.id,
        classroom_id=ds_class.id,
        title="Week 4 Notes — Pointers, Linked Lists & Optimization",
        filename="week4_notes",
        content_type="text/plain",
        summary="Core rules for pointer reassignment safety, linked list insertion order, and gradient descent step sizing.",
        extracted_topics=["Pointers & References", "Linked Lists", "Gradient Descent", "Differentiation"],
        status="processed",
        published=True,
    )
    db.add(doc)
    db.flush()
    for ch in chunk_pages([(1, doc_text)]):
        db.add(DocumentChunk(document_id=doc.id, **ch))

    # Revision items
    db.add_all([
        RevisionItem(student_id=student.id, concept_id=concepts["differentiation"].id, due_at=now - timedelta(hours=18), interval_days=2.0, recall_probability=0.41, status="overdue"),
        RevisionItem(student_id=student.id, concept_id=concepts["pointers"].id, due_at=now + timedelta(hours=2), interval_days=2.0, recall_probability=0.48, status="due"),
        RevisionItem(student_id=student.id, concept_id=concepts["linked-lists"].id, due_at=now + timedelta(hours=4), interval_days=1.5, recall_probability=0.44, status="due"),
        RevisionItem(student_id=student.id, concept_id=concepts["linear-algebra-vectors"].id, due_at=now + timedelta(days=3), interval_days=6.0, recall_probability=0.79, status="scheduled"),
        RevisionItem(student_id=student.id, concept_id=concepts["arrays"].id, due_at=now + timedelta(days=7), interval_days=12.0, recall_probability=0.88, status="scheduled"),
    ])

    # Misconception events
    db.add_all([
        MisconceptionEvent(
            student_id=student.id,
            concept_id=concepts["linked-lists"].id,
            classroom_id=ds_class.id,
            error_category="implementation",
            hypothesis="Reassigning the start reference before linking the new node drops the existing list tail.",
            evidence={"source": "assessment", "attempts": 2, "pattern": "reference overwrite order"},
            status="open",
        ),
        MisconceptionEvent(
            student_id=student.id,
            concept_id=concepts["differentiation"].id,
            classroom_id=None,
            error_category="conceptual",
            hypothesis="Confuses the sign of the derivative with the direction to move during loss minimization.",
            evidence={"source": "diagnostic", "attempts": 1, "pattern": "positive slope step direction"},
            status="open",
        ),
    ])

    # Assessments
    diag = Assessment(
        id=_sid("assessment:ds-diag"),
        creator_id=teacher.id,
        classroom_id=ds_class.id,
        learning_path_id=ds_path.id,
        title="Pointers & Linked Lists Adaptive Check",
        subject="Data Structures",
        chapter="Dynamic Structures",
        assessment_type="adaptive",
        difficulty="intermediate",
        duration_minutes=15,
        published=True,
    )
    ml_quiz = Assessment(
        id=_sid("assessment:ml-quiz"),
        creator_id=student.id,
        learning_path_id=ml_path.id,
        title="Calculus & Gradient Descent Diagnostic",
        subject="Machine Learning",
        chapter="Optimization",
        assessment_type="diagnostic",
        difficulty="intermediate",
        duration_minutes=12,
        published=True,
    )
    db.add_all([diag, ml_quiz])
    db.flush()

    db.add_all([
        Question(
            assessment_id=diag.id,
            concept_id=concepts["linked-lists"].id,
            question_type="mcq",
            prompt="When inserting a new node at the front of a non-empty linked list, which order preserves all existing nodes?",
            options=[
                "Link the new node to the current head first, then move head to the new node",
                "Move head to the new node first, then link it to head",
                "Replace the next pointer of head directly",
                "Advance head before linking the new node",
            ],
            answer_key="Link the new node to the current head first, then move head to the new node",
            explanation="Always connect the new node to the current first node before updating the start reference, otherwise the rest of the list becomes unreachable.",
            hint="Visualize what the start reference points to right after step 1.",
            misconception_tags={
                "Move head to the new node first, then link it to head": "Overwriting the start reference before saving it creates a self-loop and loses the original list."
            },
            difficulty=0.55,
            points=1.0,
        ),
        Question(
            assessment_id=diag.id,
            concept_id=concepts["pointers"].id,
            question_type="mcq",
            prompt="If two variables point to the same mutable node object and you update its value through one variable, what does the other see?",
            options=["The updated value (shared reference)", "The original value (independent copy)", "Nothing", "An error"],
            answer_key="The updated value (shared reference)",
            explanation="Both variables reference the same underlying object, so mutating it through either alias changes what both observe.",
            hint="Think about sharing one box with two labels.",
            misconception_tags={
                "The original value (independent copy)": "Confusing reference assignment with copying object values."
            },
            difficulty=0.45,
            points=1.0,
        ),
        Question(
            assessment_id=diag.id,
            concept_id=concepts["recursion"].id,
            question_type="true_false",
            prompt="Every recursive function must have at least one base case that stops making further recursive calls.",
            options=["True", "False"],
            answer_key="True",
            explanation="Without a reachable base case, calls repeat indefinitely until the call stack overflows.",
            hint="Ask what stops the chain of calls.",
            difficulty=0.35,
            points=1.0,
        ),
        Question(
            assessment_id=ml_quiz.id,
            concept_id=concepts["differentiation"].id,
            question_type="math",
            prompt="If the slope of a curve is twice the distance from 3, what is the slope at 5?",
            options=[],
            answer_key="4",
            explanation="The distance from 3 to 5 is 2, and twice that is 4.",
            hint="Multiply (5 - 3) by 2.",
            difficulty=0.45,
            points=1.0,
        ),
        Question(
            assessment_id=ml_quiz.id,
            concept_id=concepts["gradient-descent"].id,
            question_type="mcq",
            prompt="If the current slope is positive (+4), which direction should Gradient Descent move to reduce the error?",
            options=["Decrease the value (step left)", "Increase the value (step right)", "Leave it unchanged", "Multiply by the learning rate"],
            answer_key="Decrease the value (step left)",
            explanation="A positive slope means error rises to the right, so stepping left moves downhill.",
            hint="Follow the downhill direction opposite the slope.",
            misconception_tags={
                "Increase the value (step right)": "Stepping in the direction of a positive slope moves uphill toward higher error."
            },
            difficulty=0.55,
            points=1.0,
        ),
        Question(
            assessment_id=ml_quiz.id,
            concept_id=concepts["loss-functions"].id,
            question_type="mcq",
            prompt="Why is the learning rate critical in Gradient Descent?",
            options=[
                "Too large overshoots the target; too small improves slowly",
                "It determines the number of labels",
                "It guarantees reaching the global target on every surface",
                "It removes the need to inspect slope",
            ],
            answer_key="Too large overshoots the target; too small improves slowly",
            explanation="Step size controls stability versus speed of iterative improvement.",
            hint="Test extreme values inside the Learning Lab simulator!",
            difficulty=0.5,
            points=1.0,
        ),
    ])

    # Assignment & submission
    asg = Assignment(
        id=_sid("assignment:lab3"),
        classroom_id=ds_class.id,
        teacher_id=teacher.id,
        concept_id=concepts["linked-lists"].id,
        title="Lab 3: Safe Linked List Insertion & Traversal",
        description="Describe head insertion, tail append, and how to avoid losing references when removing a middle node.",
        subject="Data Structures",
        tasks=[
            "Write a constant-time insertion function for the start of a linked list.",
            "Trace pointer states for a 3-node list after deletion.",
            "Explain one edge case (empty list or single node).",
        ],
        due_at=(now + timedelta(days=4)).strftime("%Y-%m-%d"),
        max_marks=20.0,
        submission_format="Written Solution",
        status="published",
    )
    db.add(asg)
    db.flush()

    db.add(
        Submission(
            assignment_id=asg.id,
            student_id=student.id,
            content="Connect the new node to the existing first node first, then move the start marker forward. When the list is empty, the new node safely points to nothing.",
            ai_suggestion={
                "suggested_marks": 17,
                "notes": "Correct insertion order and empty-list edge case. Consider asking for the 3-node deletion trace to confirm middle-node handling.",
            },
            status="submitted",
        )
    )

    # Lesson Plan
    db.add(
        LessonPlan(
            teacher_id=teacher.id,
            classroom_id=ds_class.id,
            subject="Data Structures",
            topic="Pointer Aliasing & Linked List Rewiring",
            class_level="Undergraduate",
            duration_minutes=60,
            approach="Interactive & Problem-Based",
            objectives=[
                "Distinguish reference aliasing from copying.",
                "Perform safe head and middle insertions without losing tail nodes.",
            ],
            sections=[
                {"phase": "Hook & Introduction", "duration_minutes": 8, "content": "Show a broken head-insertion sequence and ask students to predict what disappears."},
                {"phase": "Core Explanation", "duration_minutes": 20, "content": "Walk through visual box-and-arrow diagrams step by step."},
                {"phase": "Paired Tracing Lab", "duration_minutes": 22, "content": "Pairs trace 3-node deletion and check empty-list boundaries."},
                {"phase": "Exit Ticket", "duration_minutes": 10, "content": "Short reasoning check feeding collective mastery insights."},
            ],
            status="draft",
        )
    )

    # Initial tutor thread
    thread = TutorThread(
        id=_sid("thread:gd"),
        student_id=student.id,
        learning_path_id=ml_path.id,
        title="Why does Gradient Descent work?",
        active_concept_id=concepts["gradient-descent"].id,
        is_private=True,
    )
    db.add(thread)
    db.flush()
    db.add_all([
        TutorMessage(thread_id=thread.id, sender="student", content="Why does Gradient Descent work?"),
        TutorMessage(
            thread_id=thread.id,
            sender="aether",
            content=(
                "**Prerequisite Detour Detected — Differentiation & Derivatives (38% mastery)**\n\n"
                "Before diving straight into **Gradient Descent**, your knowledge graph shows *Differentiation* "
                "is still stabilizing. A derivative gives the local slope of the error curve: when the slope is positive, "
                "moving left (decreasing the value) brings the error down.\n\n"
                "Once that sign intuition feels natural, Gradient Descent simply takes "
                "repeated small downhill steps opposite the slope. Try experimenting with step sizes inside the **Learning Lab**!"
            ),
            metadata_json={
                "detour_prerequisites": [{"name": "Differentiation & Derivatives", "mastery_pct": 38}],
                "agent_trace": [
                    {"agent": "Study Planner", "action": "Loaded your current knowledge profile"},
                    {"agent": "Knowledge Engine", "action": "Detected weak prerequisite: Differentiation (38%)"},
                    {"agent": "Tutor Engine", "action": "Reviewed prerequisite first, then returned to Gradient Descent"},
                ],
            },
        ),
    ])

    # Saved Digital Twin simulation
    sim_inputs = [
        {"name": "Differentiation & Derivatives", "mastery": 0.38, "difficulty": 0.58, "subject": "Mathematics"},
        {"name": "Gradient Descent", "mastery": 0.44, "difficulty": 0.70, "subject": "Machine Learning"},
        {"name": "Linear Regression", "mastery": 0.28, "difficulty": 0.55, "subject": "Machine Learning"},
        {"name": "Pointers & References", "mastery": 0.36, "difficulty": 0.65, "subject": "Data Structures"},
    ]
    sim_res = run_monte_carlo_simulation(sim_inputs, daily_hours=2.0, horizon_days=30, target_mastery=0.80)
    db.add(
        Simulation(
            id=_sid("sim:30d"),
            student_id=student.id,
            name="30-Day Focused Study (2h / day)",
            inputs_json={"daily_hours": 2.0, "horizon_days": 30, "target_mastery_pct": 80},
            results_json=sim_res,
        )
    )

    # Notifications
    db.add_all([
        Notification(user_id=student.id, title="Revision overdue: Differentiation", message="Recall estimate dropped to 41%. A short check will reinforce it before Gradient Descent.", category="revision", link="/student/revision"),
        Notification(user_id=student.id, title="New assignment in Data Structures", message="Lab 3: Safe Linked List Insertion & Traversal is due in 4 days.", category="assignment", link="/student/assignments"),
        Notification(user_id=student.id, title="AETHER recommendation", message="Revisiting Differentiation & Derivatives could accelerate your Gradient Descent mastery.", category="insight", link="/student/tutor"),
        Notification(user_id=teacher.id, title="Collective confusion alert", message="Enrolled students are still building fluency with Linked Lists.", category="intelligence", link="/teacher/intelligence"),
        Notification(user_id=teacher.id, title="1 submission awaiting review", message="Student User submitted Lab 3 with an evaluation suggestion ready.", category="submission", link="/teacher/assignments"),
    ])

    db.add(
        AuditLog(
            actor_id=admin.id,
            action="SYSTEM_INITIALIZED",
            target="platform",
            details={"accounts": ["student123@gmail.com", "teacher123@gmail.com", "admin123@gmail.com"]},
        )
    )

    db.commit()
