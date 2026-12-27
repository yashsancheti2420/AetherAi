# API Security
- HTTPS only, HSTS; CORS allow-list, no wildcard with credentials.
- Rate limits per IP and user; stricter for auth, join, upload and AI.
- Request size limits and pagination caps.
- Separate request and response schemas so fields like `role` cannot be mass-assigned and answer keys cannot leak.
- Parameterised queries through the ORM.
- Security headers and a Content Security Policy.
- Idempotency keys for submissions.
- Dependency scanning.
