# AI Workflows
The Orchestrator routes between agents over typed shared state. Agents never chat freely with each other.

State: `user_id, path_id, goal, concept_ids, mastery_snapshot, retrieved_chunks, hypotheses, step, errors`.

| Agent | Input → output |
|---|---|
| Curriculum | document or goal → concepts and prerequisites |
| Diagnostic | errors → hypotheses and probe questions |
| Teaching | concept and profile → lesson |
| Assessment | concept and difficulty → questions and keys |
| Evaluation | response → score, rationale, confidence |
| Retention | mastery and history → schedule (calls deterministic code) |
| Research | query → sourced passages |

```mermaid
flowchart TD
  G[Goal or syllabus] --> C[Curriculum] --> R[Human review] --> K[Graph] --> D[Diagnostic] --> M[Mastery update] --> T[Teach] --> E[Evaluate]
  E -->|error| H[Hypothesis probe] --> T
  E -->|correct| S[Schedule revision]
```
Cap steps and tokens per run; log every run in `agent_runs`.
