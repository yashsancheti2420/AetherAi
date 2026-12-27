# System Architecture
```mermaid
flowchart LR
  U[Browser] --> W[Next.js on Vercel]
  U --> S[Supabase Auth]
  W --> A[FastAPI on Render]
  A --> P[(PostgreSQL)]
  A --> C[(ChromaDB)]
  A --> F[(Object storage)]
  A --> Q[Job queue] --> K[Worker: parse, OCR, embed]
  A --> O[LangGraph] --> L[LLM provider]
  K --> P
  K --> C
```

## Decisions
1. Modular monolith plus one worker.
2. PostgreSQL holds truth; Chroma and NetworkX are rebuildable from it.
3. All protected operations pass through FastAPI.
4. Deterministic maths (mastery, scheduling, scoring) is plain Python, not LLM.
5. Long tasks return `202` with a job id.
