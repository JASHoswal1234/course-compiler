# AGENTS.md — Course Compiler

## Mission

Build an AI-native course compiler that transforms a syllabus and learning material into a structured, visual, interactive learning system.

Core loop:

Syllabus → Course → Understand → Visualize → Practice → Exam → Master

The first production-quality course should be the user's Operating Systems syllabus. The architecture must generalize later to DSA, DBMS, Computer Networks, AI/ML, mathematics, and other technical courses.

## Non-negotiable product principles

1. Accuracy over generation speed.
2. AI generates meaning; deterministic software controls calculations, rendering, and trusted state changes.
3. Never use image generation for precise academic diagrams.
4. Academic diagrams are semantic data rendered by our own system.
5. Ground generated content in user-provided/course sources where available.
6. Generated content must use structured schemas, not arbitrary free-form output.
7. Do not build a thin clone of Excalidraw or OpenFlowKit.
8. Study and selectively reuse permitted open-source components only when their licenses allow it.
9. The canonical diagram representation is our Academic Diagram DSL.
10. Keep architecture modular so the AI provider, diagram renderer, and individual academic engines can be replaced independently.

## Before changing code

1. Read this file.
2. Read the relevant documents in `/docs`.
3. Inspect existing implementation before creating new abstractions.
4. Follow the contracts in `/docs`; do not invent competing schemas.
5. Check tests and existing utilities before adding dependencies.

## AI rules

AI may:
- extract and classify syllabus content
- explain concepts
- synthesize grounded material
- generate questions
- generate semantic diagram specifications
- evaluate answers against a defined rubric
- personalize explanations

AI must not:
- directly execute SQL against the production database
- bypass application authorization
- decide trusted application state
- perform calculations that can be implemented deterministically
- generate precise academic diagrams as raster images
- return unvalidated structured data to the application

Pipeline:

AI output → schema validation → application logic → persistence/rendering.

## Diagram rules

The diagram system is an academic visualization engine, not an Excalidraw clone.

Use inspiration from:
- Excalidraw
- Mermaid
- Mermaid-to-Excalidraw
- OpenFlowKit
- React Flow
- ELK/Dagre
- DrawCMS

The system should combine:
- semantic academic diagrams
- automatic layout
- interactive editing
- animation/step-through
- our own visual language

AI controls semantics. Our software controls pixels.

## Deterministic engine rules

For CPU scheduling, page replacement, memory allocation, Banker, disk scheduling, graph algorithms, and similar computations:

User input → deterministic engine → result → AI explanation.

Never trust an LLM to calculate the authoritative result.

## Development rules

- TypeScript strict mode.
- Validate external input with Zod.
- Keep business logic out of UI components.
- Prefer small composable services.
- Do not introduce a dependency without documenting why it is needed.
- Update relevant documentation when a contract changes.
- Add or update tests with implementation changes.
- Do not silently change database/API/AI/diagram contracts.
- Never hard-code secrets.

## Definition of done

A feature is not complete until:
- implementation exists
- types/schemas are defined
- validation exists where applicable
- tests cover important behavior
- errors are handled
- relevant docs are updated
- lint/typecheck/tests pass
