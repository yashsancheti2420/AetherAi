# Threat Model
| Threat | Example | Mitigation |
|---|---|---|
| Spoofing | Stolen session | Verified tokens, MFA for staff |
| Privilege escalation | Student edits role or URL | Server-side roles and policies |
| IDOR | Guessing another class id | Ownership checks, UUIDs, tests |
| Tampering | Forged scores | Server-side grading |
| Disclosure | Retrieval leaks another user's notes | Filter inside query |
| Join-code abuse | Brute force | Long random codes, expiry, rate limits |
| Malicious upload | Zip bomb, parser exploit | Limits, sandboxed worker |
| Prompt injection | Instructions inside a PDF | Treat as data, no privileged tools |
| Denial of wallet | Mass generation | Quotas |
| Repudiation | Disputed grade change | Audit log |
| Cheating | Answer keys exposed | Never send keys before submission |

Review each release that adds a data flow.
