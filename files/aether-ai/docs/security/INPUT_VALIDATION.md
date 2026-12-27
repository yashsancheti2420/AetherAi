# Input Validation
Validate on the server with Pydantic; client checks are only for convenience.

| Input | Rule |
|---|---|
| Text | Length limits, normalise, escape on output |
| Email | Format and verification |
| Join code | Fixed alphabet and length |
| Upload | PDF, DOCX, PPTX, TXT; check content, not extension; 25 MB and 300 pages (proposed) |
| Archives inside office files | Cap decompressed size |
| LLM output | Schema validate; treat as untrusted |
| Markdown, maths | Sanitise |
| URLs fetched by Research Agent | Block private networks (SSRF) |
| CSV export | Neutralise leading `= + - @` |
