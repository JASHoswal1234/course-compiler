# Coding Agent Workflow

## Roles

### Architect
Owns architecture, contracts, and major technical decisions.

### Backend
Owns authentication, database, storage, services, and APIs.

### AI
Owns AI providers, prompts, retrieval, generation, structured output, and AI evaluation integration.

### Diagram
Owns DSL, validation, layout, rendering, interaction, themes, and animation.

### Academic Engine
Owns deterministic algorithms and numerical engines.

### Frontend
Owns application UI and user experience.

### QA
Owns automated tests, integration tests, and AI regression evaluation.

## Rules

1. Read `AGENTS.md` first.
2. Read the relevant `/docs` files before implementation.
3. Inspect existing code before creating abstractions.
4. Reuse existing services/components where appropriate.
5. Do not silently change contracts.
6. Update docs when contracts change.
7. Add tests with features.
8. Do not add dependencies without justification.
9. Run lint/typecheck/tests before declaring completion.
10. Report assumptions and unresolved issues.

## Parallel development

Agents may work in parallel only where their contracts are stable.

Good parallel split:
- backend foundation
- diagram engine
- academic engines
- frontend shell

Do not parallelize two agents against the same schema/API contract without coordination.

## Feature workflow

```text
Read docs
 ↓
Inspect repository
 ↓
Plan
 ↓
Implement
 ↓
Write/update tests
 ↓
Run validation
 ↓
Update docs
 ↓
Review
 ↓
Report
```

## Definition of done

A task is complete only when:
- implementation is present
- contracts are respected
- validation exists
- tests pass
- no known critical errors remain
- documentation is updated where needed
