# Memory
| Layer | Holds | Store |
|---|---|---|
| Working | Current conversation window | Graph state |
| Session | Thread summary | PostgreSQL |
| Learner model | Mastery, misconceptions, history | PostgreSQL |
| Knowledge | Documents and concepts | Chroma, PostgreSQL |

Only assessment evidence changes mastery; chat text alone does not. Knowledge demonstrated in one path is reused in others. Teachers see classroom-scoped evidence only. Students can view and delete their tutor history.
