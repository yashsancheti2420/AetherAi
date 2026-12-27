<p align="center">
  <img src="frontend/public/aether-logo-full.png" alt="AETHER AI — Educational Intelligence System" width="320" />
</p>

<h1 align="center">AETHER AI</h1>

<p align="center">
  <strong>Learn Anything. Master Everything. Forget Nothing.</strong><br/>
  An Autonomous Educational Operating System — not another AI chatbot with a dashboard.
</p>

<p align="center">
  <code>Next.js 15 + TypeScript</code> · <code>Three.js 0.170.0</code> · <code>FastAPI</code> · <code>SQLAlchemy</code> · <code>NetworkX</code> · <code>Bayesian Knowledge Tracing</code> · <code>Monte Carlo Digital Twin</code>
</p>

---

## Why AETHER AI?

Conventional EdTech tools serve static material or wrap a chatbot around PDFs. AETHER builds a **continuously evolving representation of every learner's knowledge** — mapping prerequisites, distinguishing self-reported confidence from verified mastery, diagnosing *why* mistakes happen, scheduling adaptive revisions, and transforming classroom data into actionable educator intelligence while strictly protecting student privacy.

---

## Quick Start for Judges (Clone → Running in 1 Command)

### Prerequisites
- **Python 3.11+**
- **Node.js LTS (18+)**
- **Git** *(and Google Chrome, optional — falls back to your default browser)*

No Docker, PostgreSQL server, Supabase project, or API keys are required to run the full demo.

### 1. Clone the repository
```bash
git clone https://github.com/yashsancheti2420/AetherAi.git
cd AetherAi
```

### 2. Launch everything automatically
The launcher creates `backend/.venv`, installs any missing Python & npm packages, initializes and seeds the database, boots both servers, and **opens Google Chrome automatically** to `http://127.0.0.1:3000`.

- **Windows:**
  ```powershell
  .\start.bat
  ```
  *(Or double-click `start.bat`)*

- **macOS / Linux:**
  ```bash
  chmod +x start.sh && ./start.sh
  ```

- **Any OS (direct Python):**
  ```bash
  python start.py
  ```

### Running Services
| Service | URL |
|---|---|
| **Web App (Landing + Portals)** | `http://127.0.0.1:3000` |
| **FastAPI Interactive API Docs (OpenAPI)** | `http://127.0.0.1:8000/docs` |
| **Health Check** | `http://127.0.0.1:8000/api/v1/health` |

> Press `Ctrl+C` in the launcher terminal to cleanly stop both backend and frontend.

---

## Pre-Seeded Demo Accounts

All accounts, classrooms, concepts, assessments, misconceptions, revision schedules, assignments, and simulations are seeded automatically on first launch.

| Portal | Login URL | Email | Password |
|---|---|---|---|
| **Student** | `/student/login` | `student123@gmail.com` | `Studdent123!` |
| **Teacher (Educator workspace)** | `/teacher/login` | `teacher123@gmail.com` | `Teacher123!` |
| **Administrator** | `/admin/login` | `admin123@gmail.com` | `Admin123!` |

**Classroom Join Codes:** `AETHER-DS1` *(Data Structures — Section A)* · `AETHER-ML2` *(Applied Machine Learning — Studio)*

*(Demo credentials are pre-filled on the login pages for quick evaluation.)*

---

## 2-Minute Judge Demo Walkthrough

1. **Landing Hero (`/`)** — Scroll down to experience the Three.js **Video Ribbon** 3D scroll hero (single smoothed scroll scalar `p += (target - p) * 0.09`, fixed 161-point centripetal `CatmullRomCurve3` rail, un-mirrored back-face shader, dynamic FOV below 16:9, settling into a 3×2 interactive grid with hover pills).
2. **Prerequisite-Aware AI Tutor (`/student/login` → AI Tutor)** — Ask *"Why does Gradient Descent work?"*. AETHER checks the knowledge graph, detects Alex's gap in **Differentiation (38%)**, performs a targeted prerequisite detour, then returns to Gradient Descent — displaying the **Orchestrator agent trace**.
3. **Evidence-Based Mastery (`/student/learning` → open any path)** — Click **I Understand**. Notice mastery **does not** jump to Mastered — AETHER logs self-reported confidence separately and requires assessment evidence via **Bayesian Knowledge Tracing (BKT)**.
4. **Living Knowledge Graph (`/student/knowledge-graph`)** — Explore the interactive React Flow DAG with cross-subject prerequisites, subject/status filtering, node inspector, and mobile-friendly List View.
5. **Misconception Autopsy (`/student/cognitive-profile`)** — Run **Analyze My Mistake** to classify errors (*conceptual, calculation, implementation, careless, insufficient*) with evidence-backed hypotheses, and review mastery progression & CSV export.
6. **Interactive Learning Lab (`/student/learning-lab`)** — Experiment with **Gradient Descent** (live loss parabola `L(w) = (w − 3)²` + step scrubber) and the **Linked List Pointer Stepper** (Safe Insertion vs. Broken Overwrite Bug).
7. **Academic Digital Twin (`/student/digital-twin`)** — Run and compare 200-trial **Monte Carlo** study trajectory simulations (explicitly labeled as *estimates*).
8. **Educator Workspace & Privacy Boundary (`/teacher/login` → Intelligence / Classrooms)** — Inspect **Collective Confusion Detection** heatmaps, AI Lesson Planner drafts, Assignments with editable AI grading suggestions, CSV reports, and click a student profile to verify **private independent goals & tutor chats are excluded**.
9. **Admin Operations (`/admin/login`)** — Inspect users, account suspension safeguards, institutions, AI orchestrator runs, and security audit logs.

---

## The Six Core Intelligence Engines

| Engine | Implementation | Uses LLM? |
|---|---|---|
| **1. Cognitive Intelligence** | Bayesian Knowledge Tracing (BKT) posterior updates + Misconception Autopsy classifier | No (deterministic) |
| **2. Autonomous Learning Intelligence** | Orchestrator coordinating Curriculum, Diagnostic, Teaching, Assessment, Retention, Research & Evaluation steps (`agent_runs` logged) | Optional via `LLMProvider` |
| **3. Knowledge Intelligence** | NetworkX directed acyclic prerequisite graph (cycle rejection + topological roadmap) + document chunking & TF retrieval | Optional extraction |
| **4. Retention Intelligence** | Exponential forgetting curve $R(t) = e^{-t/S}$ + performance-adaptive SM-2 spaced repetition | No (deterministic) |
| **5. Academic Digital Twin** | 200-trial Monte Carlo probabilistic trajectory & bottleneck simulator | No (deterministic) |
| **6. Multimodal / Document Intelligence** | PDF, DOCX, TXT & Markdown syllabus/note ingestion (`pypdf`, `python-docx`) with editable topic preview | Optional |

---

## Automated Tests

Verify auth, RBAC isolation, suspended-account login blocking, self-report ≠ mastery, teacher privacy boundaries, BKT updates, prerequisite cycle rejection, and Monte Carlo simulations:

```powershell
# Windows
cd backend
.\.venv\Scripts\python.exe -m pytest -v
```

```bash
# macOS / Linux
cd backend
./.venv/bin/python -m pytest -v
```

Latest verified result: **6 / 6 pytest tests passed** · **`next build` 34 / 34 routes compiled cleanly (strict TypeScript)**.

---

## Security & Privacy Highlights

- **Backend-enforced RBAC** — Student, Teacher, and Admin roles are verified server-side via HMAC-signed JWTs and PBKDF2-SHA256 password hashes; modifying frontend URLs cannot escalate privileges.
- **Suspended account blocking** — Suspended accounts are blocked at `/api/v1/auth/login` (`403`) and all protected routes (`401`).
- **Strict classroom privacy** — Teachers only see enrolled classroom data; students' private independent learning paths and AI tutor conversations are excluded.
- **Human-in-the-loop AI** — Teachers approve/edit AI-generated lesson plans, assessments, and grading suggestions before publishing or returning marks.

---

## Optional Production Configuration

Copy `.env.example` to `.env` (created automatically by the launcher) to customize:

| Variable | Default | Purpose |
|---|---|---|
| `DATABASE_URL` | `sqlite:///./aether.db` | Switch to PostgreSQL (`postgresql+psycopg://...`) |
| `GEMINI_API_KEY` | *(empty — works offline)* | Enable live Gemini responses via pluggable `LLMProvider` |
| `LLM_MODEL` | `gemini-2.0-flash` | Target Gemini model name |
| `SECRET_KEY` | dev secret | Change to a strong random secret in production |
| `NEXT_PUBLIC_API_URL` | `http://127.0.0.1:8000/api/v1` | FastAPI base URL for the frontend |

---

## Repository Structure

```text
AetherAi/
├── start.bat / start.sh / start.py   # Single-command auto-installer & launcher
├── .env.example                      # Configuration template
├── backend/
│   ├── app/
│   │   ├── api/                      # auth, student, teacher, common/admin routes
│   │   ├── agents/                   # Orchestrator & specialized workflows
│   │   ├── intelligence/             # BKT mastery, misconception, retention, digital twin
│   │   ├── knowledge/                # NetworkX DAG & PDF/DOCX/TXT ingestion/RAG
│   │   ├── providers/                # Pluggable LLMProvider (Gemini + local engine)
│   │   ├── database/                 # SQLAlchemy models & idempotent seed data
│   │   └── security/                 # Password hashing, JWT auth, RBAC policies
│   └── tests/                        # Automated pytest suite
├── frontend/
│   ├── app/                          # Landing (/), /student/*, /teacher/*, /admin/*
│   ├── components/
│   │   ├── landing/RibbonHero/       # Three.js Video Ribbon hero
│   │   └── ui/                       # AppShell, AuthCard, shared primitives
│   ├── contexts/ & lib/              # AuthContext, theme toggle, typed API client
│   └── public/                       # Watermark-free AETHER AI brand assets
└── files/                            # Full PRD & architecture documentation
```
