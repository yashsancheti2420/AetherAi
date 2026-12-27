# Testing Strategy
Unit (many), integration, end-to-end (Playwright, proposed), AI evaluation, security, performance.
CI gate: lint, types, unit, integration, isolation tests. End-to-end covers PRD workflows A–C. LLM calls are faked in CI; real-model evaluation runs separately.
