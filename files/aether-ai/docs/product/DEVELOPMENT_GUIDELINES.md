# Development Guidelines
- Trunk-based: short branches, pull requests, one review, green CI.
- Conventional Commits.
- TypeScript strict; ESLint and Prettier. Python: type hints, Ruff, mypy.
- Layers: route → service → repository. No database calls in routes.
- Every endpoint declares its authorisation policy.
- Schema changes go through migrations.
- Prompts are versioned files, not inline strings.
- Never log passwords, tokens, or full student conversations.
- Done means: tests, error states, empty states, mobile, both themes, docs updated.
