# Integrations
| Service | Use | If it fails |
|---|---|---|
| Supabase Auth | Sign-in | Block new logins, show status |
| Google OAuth | Social login | Offer email login |
| Gemini API | Generation | Retry, then degrade |
| Embedding model | Retrieval | Queue ingestion |
| Object storage (proposed: Supabase Storage) | Uploads, reports | Retry |
| Email provider (to choose) | Verification, notices | Queue |
| Vercel, Render | Hosting | Roll back |

Every integration sits behind an interface. Check each provider's data retention and training terms, and age restrictions, before sending student data.
