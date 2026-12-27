# Authentication
Supabase Auth: email and password, Google, email verification, password reset.

Pages: `/student/login`, `/student/register`, `/teacher/login`, `/teacher/register`.

1. Client signs in with Supabase.
2. API verifies token signature, issuer, audience and expiry.
3. API loads role and status from PostgreSQL.

Role is set by a server-side process, never from client-editable metadata. Google sign-in on a teacher page does not grant teacher access; the account stays pending until registration (and institution approval where needed) is complete. "Remember me" controls how long the session persists. Admin accounts are created by invitation and require MFA.
