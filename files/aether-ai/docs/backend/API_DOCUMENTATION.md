# API (v1, design draft)
Base `/api/v1`. JSON. `Authorization: Bearer <Supabase access token>`. Cursor pagination `?cursor=&limit=`. FastAPI's OpenAPI output becomes the authoritative contract.

| Method and path | Who | Purpose |
|---|---|---|
| GET /me | any | Account, role, memberships |
| POST /onboarding | student | Complete profile |
| POST /classrooms | teacher | Create |
| GET /classrooms/{id} | member | Details |
| POST /classrooms/join | student | Join by code |
| DELETE /classrooms/{id}/students/{sid} | owner | Remove |
| POST /documents | any | Upload, returns job |
| GET /jobs/{id} | owner | Job status |
| POST /learning-paths | student | Create |
| PATCH /learning-paths/{id}/curriculum | owner | Edit topics |
| POST /learning-paths/{id}/confirm | owner | Build roadmap |
| GET /learning-paths/{id}/graph | owner | Nodes and edges |
| POST /tutor/messages | student | Streamed reply (SSE) |
| POST /assessments | student, teacher | Generate |
| POST /assessments/{id}/attempts | student | Start |
| POST /attempts/{id}/responses | owner | Answer |
| POST /attempts/{id}/submit | owner | Grade |
| GET /revision/due | student | Due items |
| POST /assignments | teacher | Create |
| POST /assignments/{id}/submissions | enrolled | Submit |
| PATCH /submissions/{id}/grade | owner teacher | Confirm marks |
| GET /classrooms/{id}/analytics | owner | Aggregates |

## Errors
```json
{"error":{"code":"CLASS_CODE_INVALID","message":"That classroom code isn't valid.","request_id":"req_123","details":[]}}
```
Statuses: 400, 401, 403, 404 (also for resources the caller may not know exist), 409, 422, 429, 500, 503.
