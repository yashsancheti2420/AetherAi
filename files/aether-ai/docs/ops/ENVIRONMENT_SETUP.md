# Environment Setup
Requires Git, Node.js LTS, Python 3.11+, Docker.

These steps apply once the project is scaffolded.
```bash
cp .env.example .env
docker compose up -d            # postgres, chroma
cd backend && python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt && alembic upgrade head
uvicorn app.main:app --reload
# new terminal
cd frontend && npm install && npm run dev
```
| Variable | Where |
|---|---|
| NEXT_PUBLIC_API_URL, NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY | frontend |
| DATABASE_URL, SUPABASE_JWKS_URL, SUPABASE_SERVICE_ROLE_KEY | backend |
| GEMINI_API_KEY, LLM_MODEL, EMBEDDING_MODEL, CHROMA_URL | backend |
