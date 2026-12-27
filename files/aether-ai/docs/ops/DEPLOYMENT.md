# Deployment
Environments: local, staging, production, with separate Supabase projects and data.

| Part | Host |
|---|---|
| Web | Vercel |
| API and worker | Render (separate services) |
| PostgreSQL | Managed |
| ChromaDB | Service with a persistent disk |

PaddleOCR is memory-hungry: give the worker its own instance. Flow: CI → staging → smoke test → approve → production. Run backward-compatible migrations first. Back up the database and test restores. Roll back by redeploying the previous build.
