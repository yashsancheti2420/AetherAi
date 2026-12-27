# Authorization
Role + relationship + resource ownership, checked on every request.

| Resource | Student | Teacher | Admin |
|---|---|---|---|
| Own learning paths and chats | full | none | no content access by default |
| Classroom | if enrolled | if owner | manage within institution |
| Classmates' records | none | own class only | audited |
| Answer keys | after release | own | none |
| Grades | read own | write own class | none |
| Users and institutions | self | self | own scope |

A teacher sees a student's mastery only from classroom-linked activity, plus anything the student explicitly shares. Every policy has allow and deny tests.
