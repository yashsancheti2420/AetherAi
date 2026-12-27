# Backend Architecture
```text
backend/app/
  main.py
  api/          auth, students, teachers, classrooms, learning, assessments,
                assignments, knowledge_graph, analytics, documents, admin
  services/     use cases and transactions
  agents/       orchestrator + 7 agents
  intelligence/ cognitive, mastery, misconception, retention, digital_twin, recommendation
  knowledge/    ingestion, document_parser, embeddings, retrieval, knowledge_graph
  providers/    llm, embedding, ocr, storage interfaces
  database/     models, schemas, database, repositories/
  security/     token verification, policies
  middleware/   request id, rate limit, logging
  workers/      background jobs
  utils/
```
Request: verify token → load account and memberships → policy check → service → repository → typed response. Jobs are idempotent with retries and a stored status.
