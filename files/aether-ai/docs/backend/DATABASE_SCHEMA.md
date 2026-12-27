# Database Schema
UUID keys; `created_at`, `updated_at` everywhere.

| Table | Key columns |
|---|---|
| users | id (= auth id), email, role, status |
| student_profiles / teacher_profiles | user_id PK/FK, profile fields |
| institutions | name, type |
| memberships | user_id, institution_id, role, status; unique pair |
| classrooms | teacher_id, institution_id?, name, join_code_hash, code_expires_at |
| enrollments | classroom_id, student_id, status; unique pair |
| learning_paths | student_id, classroom_id?, mode, goal, status |
| curriculum | learning_path_id or classroom_id, structure jsonb, confirmed_at |
| concepts | name, subject, owner_scope |
| knowledge_edges | from_concept, to_concept, type, confidence; no self-loops |
| learner_mastery | student_id, concept_id, p_mastery, evidence_count; unique pair |
| documents / document_chunks | owner, scope, status / document_id, text, page |
| assessments / questions | config / type, body, answer_key, difficulty |
| attempts / responses | assessment_id, student_id / answer, score, grader |
| misconception_events | student_id, concept_id, type, evidence jsonb, status |
| revision_items | student_id, concept_id, due_at, interval_days |
| assignments / submissions | classroom_id, due_at / marks, ai_suggestion, reviewed_by |
| agent_runs | workflow, status, model, prompt_version, tokens |
| notifications / audit_logs | user_id / actor, action, target |

Added beyond the PRD: resources, lesson_plans, tutor_threads, tutor_messages, simulations, consent_records, mastery_history, jobs.

Index foreign keys, `revision_items(student_id, due_at)` and `learner_mastery(student_id)`. Reject prerequisite cycles in the service layer. Enable row-level security as a second defence; note that a privileged database role bypasses it, so the API connects with a restricted role.
