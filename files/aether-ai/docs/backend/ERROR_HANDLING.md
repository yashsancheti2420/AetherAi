# Error Handling
- One error envelope (see API_DOCUMENTATION.md) with a request id.
- Internal details and stack traces never reach the client.
- LLM calls: timeout, bounded retries with backoff, schema validation, one repair attempt, then a clear failure.
- Agent workflows checkpoint state and resume; steps that write are idempotent.
- If AI is down, existing lessons, graph, revision and assignments still work.
- Autosave assessment answers; never lose a submission.
- Messages say what happened and what to do: "We couldn't read this PDF. Upload a text-based file or add topics manually."
