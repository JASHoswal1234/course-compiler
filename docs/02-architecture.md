# System Architecture

## High-level architecture

```text
                    Next.js Application
                           |
                     API / Services
                           |
       +-------------------+-------------------+
       |                   |                   |
 Course/Document       AI Services       Academic Engines
       |                   |                   |
       |              Retrieval/Models         |
       |                   |                   |
       +-------------------+-------------------+
                           |
                    PostgreSQL/pgvector
                           |
                    Supabase Storage
```

## Major domains

### Course domain
Owns courses, units, topics, concepts, prerequisites, and progress.

### Document domain
Owns uploads, extraction, chunks, metadata, and source references.

### AI domain
Owns model providers, prompts, retrieval context, structured generation, retries, and AI evaluation.

### Diagram domain
Owns the Academic Diagram DSL, validation, layout, rendering, interaction, themes, and animation.

### Academic engine domain
Owns deterministic algorithms and numerical calculations.

### Practice domain
Owns questions, attempts, scoring, and answer evaluation.

### PYQ domain
Owns previous-year question ingestion and analytics.

### Student domain
Owns progress, mastery, revision, and recommendations.

## Data flow

### Syllabus

Syllabus → extraction → structured extraction → validation → course graph → persistence.

### Content

Topic → retrieval → context builder → AI generation → schema validation → quality checks → persistence.

### Diagram

Topic/content → diagram planner → DSL → validation → layout → renderer → interactive diagram.

### Numerical

Input → deterministic engine → result → visualization → AI explanation.

## Architectural boundaries

LLMs must not:
- directly write SQL
- directly mutate trusted application state
- bypass authorization
- replace deterministic algorithms
- produce authoritative numerical results
- control renderer internals

## Modularity

The following must be replaceable:
- AI provider
- embedding model
- retrieval implementation
- diagram renderer
- layout engine
- academic engines
- storage provider

## Asynchronous work

Long operations such as document processing and large course generation should be designed so they can move to background jobs without changing the public API contract.

Start simple; introduce a job system only when required.
