# Authentication Security
- Passwords are handled by Supabase; we never store them.
- Minimum 8 characters, breached-password check where available.
- Neutral messages on login and reset to prevent account enumeration.
- Rate limit sign-in, reset and verification.
- Short-lived access tokens with refresh rotation; choose token storage deliberately (HTTP-only cookies preferred) and add CSRF protection with cookies.
- MFA required for admins, recommended for teachers.
- Exact allow-list of redirect URLs.
- Suspended accounts are rejected on every request, not only at login.
