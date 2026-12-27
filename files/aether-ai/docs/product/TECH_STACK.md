# Tech Stack
| Layer | Choice | Note |
|---|---|---|
| Web | Next.js, TypeScript, Tailwind | |
| Motion / 3D | Framer Motion; three.js 0.170.0 | three is for the landing hero |
| Graph / charts | React Flow, Recharts | |
| API | Python, FastAPI | Modular monolith |
| Agents | LangGraph | Controlled workflows |
| LLM | Gemini API | Behind `LLMProvider`; model names from env |
| ML | scikit-learn; PyTorch later | |
| Graph analysis | NetworkX | Built in memory from PostgreSQL |
| Vectors | ChromaDB | Needs persistent storage |
| Data | PostgreSQL, SQLAlchemy, Alembic | Source of truth |
| Auth | Supabase Auth | |
| Documents | PyMuPDF, PaddleOCR; DOCX/PPTX parsers (python-docx, python-pptx) | Check PyMuPDF's licence terms for a commercial SaaS |
| Jobs | Task queue + worker (proposed: Redis-based) | Ingestion, OCR, embeddings |
| Hosting | Vercel, Render | |

Pin exact versions in lockfiles when the project is scaffolded.
