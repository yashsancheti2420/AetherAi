# Project Structure

## Documentation (in this package)
```text
aether-ai/
├── README.md
├── CHANGELOG.md
├── STRUCTURE.md
└── docs/
    ├── ai/
    │   ├── AI_ARCHITECTURE.md
    │   ├── AI_EVALUATION.md
    │   ├── AI_WORKFLOW.md
    │   ├── MEMORY_ARCHITECTURE.md
    │   ├── MODEL_DOCUMENTATION.md
    │   ├── PROMPT_ENGINEERING.md
    │   └── RAG_ARCHITECTURE.md
    ├── backend/
    │   ├── API_DOCUMENTATION.md
    │   ├── AUTHENTICATION.md
    │   ├── BACKEND_ARCHITECTURE.md
    │   ├── DATABASE_SCHEMA.md
    │   ├── ERROR_HANDLING.md
    │   └── INTEGRATIONS.md
    ├── design/
    │   ├── ANIMATIONS.md
    │   ├── DESIGN_SYSTEM.md
    │   ├── RESPONSIVENESS.md
    │   └── UI_UX_GUIDELINES.md
    ├── frontend/
    │   └── FRONTEND_ARCHITECTURE.md
    ├── ops/
    │   ├── DEPLOYMENT.md
    │   ├── ENVIRONMENT_SETUP.md
    │   └── PERFORMANCE.md
    ├── product/
    │   ├── DEVELOPMENT_GUIDELINES.md
    │   ├── PRD.md
    │   ├── PROJECT_OVERVIEW.md
    │   ├── SYSTEM_ARCHITECTURE.md
    │   ├── TASKS.md
    │   ├── TECH_STACK.md
    │   └── USER_FLOWS.md
    ├── security/
    │   ├── AI_SECURITY.md
    │   ├── API_SECURITY.md
    │   ├── AUTHORIZATION.md
    │   ├── AUTH_SECURITY.md
    │   ├── DATA_PRIVACY.md
    │   ├── INPUT_VALIDATION.md
    │   ├── SECRETS_MANAGEMENT.md
    │   ├── SECURITY.md
    │   ├── SECURITY_TESTING.md
    │   └── THREAT_MODEL.md
    └── testing/
        ├── INTEGRATION_TESTING.md
        ├── TESTING.md
        └── UNIT_TESTING.md
```

## Planned application code
```text
aether-ai/
├── frontend/
│   ├── app/            (student/, teacher/, admin/, page.tsx)
│   ├── components/     (ui, landing/RibbonHero, student, teacher, learning, knowledge-graph, assessments, charts)
│   ├── services/  hooks/  contexts/  types/  lib/
│   └── public/videos/
├── backend/
│   ├── app/            (api, services, agents, intelligence, knowledge, providers, database, security, middleware, workers, utils)
│   ├── migrations/
│   ├── tests/          (unit, integration, security, evaluation)
│   └── requirements.txt
├── docs/
├── docker-compose.yml
├── .env.example
└── README.md
```
