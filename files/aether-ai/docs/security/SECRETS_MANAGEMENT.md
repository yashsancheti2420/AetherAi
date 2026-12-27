# Secrets Management
- Stored in Vercel, Render and Supabase secret settings; local `.env` is git-ignored.
- `.env.example` holds names only.
- Service-role and LLM keys stay on the backend. The Supabase anon key is public by design and relies on row-level security.
- Separate keys per environment, least privilege.
- Secret scanning in CI. If leaked: revoke and rotate first, then clean history.
