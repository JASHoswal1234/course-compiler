# Technical Roadmap

This roadmap defines the phased implementation of the Course Compiler, with measurable acceptance criteria for each phase.

---

## Phase 0 — Architecture & Contracts ✅

**Status:** Complete

**Delivered:**
- Product definition (`00-product.md`)
- System architecture (`02-architecture.md`)
- Database schema (`04-database.md`)
- API contracts (`05-api-contracts.md`)
- AI architecture and provider interface (`06-ai-architecture.md`)
- Content schema (`07-content-schema.md`)
- Diagram DSL specification (`09-diagram-dsl.md`)
- Diagram rendering system (`10-rendering-system.md`)
- Academic engine specification (`11-academic-engines.md`)
- Agent workflow (`13-agent-workflow.md`)
- This roadmap (`14-roadmap.md`)

---

## Phase 1 — Foundation

**Goal:** Establish the technical foundation for all subsequent features.

**Deliverables:**
- Next.js 14+ application with App Router
- TypeScript strict mode configuration
- Tailwind CSS + shadcn/ui component library
- Supabase project (PostgreSQL + Auth + Storage)
- User authentication (sign up, sign in, sign out)
- Environment variable configuration
- ESLint + Prettier
- Vitest for unit tests
- Playwright for end-to-end tests
- Basic project structure:
  ```
  /app
  /components
  /lib
    /ai
    /db
    /schemas
    /services
  /tests
  ```

**Acceptance Criteria:**
- [ ] Application deploys successfully to Vercel
- [ ] User can sign up with email/password via Supabase Auth
- [ ] User can sign in and see authenticated dashboard
- [ ] User can sign out
- [ ] TypeScript compiles without errors
- [ ] ESLint passes with zero errors
- [ ] Vitest runs successfully (even with placeholder tests)
- [ ] Playwright runs successfully with at least one auth flow test
- [ ] Environment variables documented in `.env.example`
- [ ] README contains setup instructions

**Tests Required:**
- Auth flow: sign up → sign in → access protected page → sign out
- TypeScript: `npm run typecheck` passes
- Linting: `npm run lint` passes
- Unit tests: `npm run test` passes

---

## Phase 2 — Documents

**Goal:** Enable users to upload course materials and extract text content.

**Deliverables:**
- Course CRUD operations (create, read, update, delete)
- File upload to Supabase Storage
- Document entity with processing status
- Text extraction from PDF (initially; defer PPT/DOC)
- Document chunking for retrieval
- Source metadata preservation
- Document processing workflow (pending → processing → completed/failed)

**Acceptance Criteria:**
- [ ] User can create a new course with title and description
- [ ] User can view list of their courses
- [ ] User can view course details
- [ ] User can update course title/description
- [ ] User can delete a course (with confirmation)
- [ ] User can upload a PDF file to a course (max 50MB)
- [ ] Upload validates file type and size
- [ ] Uploaded file appears in document list with "pending" status
- [ ] User can trigger document processing
- [ ] Processing extracts plain text from PDF
- [ ] Processing creates chunks (~800 tokens, 100 token overlap)
- [ ] Processing preserves page numbers and metadata
- [ ] Document status updates to "completed" when done
- [ ] Document status updates to "failed" with error message on failure
- [ ] User cannot upload duplicate files (same filename + course)

**Tests Required:**
- Course CRUD operations (unit + integration)
- File upload validation (reject invalid types, oversized files)
- PDF extraction (sample PDF → verify text extracted)
- Chunking logic (verify chunk sizes, overlap, metadata)
- Processing workflow (pending → processing → completed)
- Error handling (invalid PDF, extraction failure)

**Database Migrations:**
- Create `courses`, `documents`, `document_chunks` tables

---

## Phase 3 — Syllabus Compiler

**Goal:** Automatically extract course structure (units, topics) from syllabus using AI.

**Deliverables:**
- AI provider interface implementation (GeminiProvider)
- Syllabus parsing with structured extraction
- Unit and topic entities
- Prerequisite relationship graph
- Editable course structure UI
- Manual reordering of units/topics

**Acceptance Criteria:**
- [ ] AIProvider interface implemented for Gemini
- [ ] User can trigger syllabus parsing from uploaded documents
- [ ] AI extracts units with titles and descriptions
- [ ] AI extracts topics within units with titles and descriptions
- [ ] AI identifies prerequisite relationships between topics
- [ ] Extracted structure stored in database
- [ ] User can view extracted course structure (units → topics tree)
- [ ] User can edit unit titles and descriptions
- [ ] User can edit topic titles and descriptions
- [ ] User can reorder units (drag-and-drop or up/down buttons)
- [ ] User can reorder topics within units
- [ ] User can add/remove topics manually
- [ ] Prerequisite relationships visualized (optional for MVP)

**Tests Required:**
- Gemini provider: generate() and generateStructured() with mock responses
- Syllabus parsing: sample syllabus → verify structure extracted
- Schema validation: verify extracted JSON matches expected schema
- Manual editing: update title, reorder, verify persistence
- Error handling: invalid syllabus, AI failure, retry logic

**Database Migrations:**
- Create `units`, `topics`, `topic_prerequisites` tables

---

## Phase 4 — AI Content

**Goal:** Generate structured, high-quality content for each topic using AI and retrieval.

**Deliverables:**
- Embedding generation (document chunks)
- Retrieval service (similarity search)
- Context construction for AI prompts
- Content generation with ConceptContent schema
- Source reference tracking
- Individual section regeneration
- Content quality validation

**Acceptance Criteria:**
- [ ] Document chunks embedded using Gemini embedding model
- [ ] Embeddings stored in `document_chunks.embedding` (pgvector)
- [ ] Retrieval service finds top-k relevant chunks by similarity
- [ ] Retrieval filters by course context
- [ ] Content generation retrieves relevant chunks
- [ ] Content generation constructs prompt with course context
- [ ] AI generates structured ConceptContent JSON
- [ ] Generated content validates against Zod schema
- [ ] Content includes source references (document, page, chunk)
- [ ] User can view generated content for a topic
- [ ] User can regenerate specific sections (definition, explanation, examples, etc.)
- [ ] Content persists with prompt/model version
- [ ] Content displays source references as footnotes/links

**Tests Required:**
- Embedding generation: verify vector dimensions
- Retrieval: query → verify relevant chunks returned
- Context construction: verify prompt includes chunks + course context
- Content generation: topic → verify ConceptContent structure
- Schema validation: valid/invalid content JSON
- Source references: verify chunk IDs tracked
- Regeneration: update single section, verify only that section changes

**Database Migrations:**
- Add `document_chunks.embedding` column (pgvector)
- Create `content` table
- Create IVFFlat index on embeddings (after sufficient data)

---

## Phase 5 — Diagram Engine

**Goal:** Generate semantic diagrams from topics and render them as SVG.

**Deliverables:**
- Diagram DSL TypeScript types + Zod schemas
- Diagram DSL validators (common + type-specific)
- AI diagram planner (decides when/what diagram to generate)
- AI diagram generator (produces DSL JSON)
- Automatic layout engine (ELK or Dagre)
- SVG renderer
- Diagram storage and retrieval

**Acceptance Criteria:**
- [ ] Diagram DSL types defined in TypeScript
- [ ] Zod schemas validate DSL for all initial types (flowchart, state-machine, architecture, tree, graph, gantt)
- [ ] Validators enforce type-specific rules (e.g., flowchart has 1 start node)
- [ ] AI planner decides if topic benefits from diagram
- [ ] AI generator produces valid DSL JSON
- [ ] Layout engine positions nodes automatically
- [ ] SVG renderer converts DSL → SVG output
- [ ] User can view diagram for a topic (if generated)
- [ ] Diagram renders correctly in browser
- [ ] Diagram validates before rendering (invalid DSL rejected)
- [ ] Diagrams persist to database with prompt/model version

**Tests Required:**
- DSL validation: valid/invalid diagrams for each type
- Type-specific validators: flowchart rules, state machine rules, etc.
- Layout engine: DSL → positioned nodes (verify no overlaps)
- SVG rendering: positioned DSL → valid SVG markup
- AI generation: topic → verify valid DSL produced
- End-to-end: topic → generate → store → retrieve → render

**Database Migrations:**
- Create `diagrams` table

**Dependencies:**
- Choose and integrate layout library (ELK or Dagre)
- Research: test both with sample OS diagrams, document choice

---

## Phase 6 — Diagram Interaction

**Goal:** Make diagrams interactive with zoom, pan, navigation, and animation.

**Deliverables:**
- React Flow integration (defer if SVG sufficient for MVP)
- Zoom and pan controls
- Node selection and inspection
- Highlighting (hover, focus)
- Label editing (in-place)
- Step-by-step animation
- Sketch theme rendering
- Diagram export (PNG, SVG)

**Acceptance Criteria:**
- [ ] User can zoom in/out on diagram
- [ ] User can pan around diagram
- [ ] User can click node to view details (description, metadata)
- [ ] Hovering node highlights it
- [ ] User can edit node labels in-place (if editable mode enabled)
- [ ] Diagrams with animation sequences support step-through
- [ ] Animation highlights nodes/connections progressively
- [ ] Each animation step shows explanation text
- [ ] Sketch theme applied (hand-drawn style, cream background)
- [ ] User can export diagram as PNG
- [ ] User can export diagram as SVG

**Tests Required:**
- Zoom/pan: verify viewport transformations
- Node inspection: click node → details displayed
- Label editing: change label → verify persisted
- Animation: step through sequence → verify highlights correct nodes
- Export: verify PNG/SVG output is valid

**Dependencies:**
- Evaluate React Flow vs pure SVG + D3 for interactivity
- Animation: implement semantic step execution (no hardcoded pixels)

---

## Phase 7 — Academic Engines

**Goal:** Implement deterministic algorithms for OS numerical problems.

**Deliverables:**
- CPU scheduling engines (FCFS, SJF, Priority, Round Robin)
- Page replacement engines (FIFO, LRU, Optimal)
- Memory allocation engines (First Fit, Best Fit, Worst Fit)
- Banker's algorithm (safety check, resource request)
- Disk scheduling engines (FCFS, SSTF, SCAN, C-SCAN)
- Input/output schemas (Zod validation)
- Visualization data generation (Gantt charts, tables)
- Unit tests for all engines
- Integration with AI explanation (engine result → AI narration)

**Acceptance Criteria:**
- [ ] FCFS CPU scheduling: input processes → Gantt data, waiting time, turnaround time
- [ ] SJF CPU scheduling: correct shortest-job ordering
- [ ] Priority scheduling: correct priority-based execution
- [ ] Round Robin: correct time quantum rotation
- [ ] FIFO page replacement: correct page fault calculation
- [ ] LRU page replacement: correct least-recently-used eviction
- [ ] Optimal page replacement: correct optimal lookahead eviction
- [ ] First Fit memory allocation: correct first-available block selection
- [ ] Best Fit: correct smallest-sufficient block selection
- [ ] Worst Fit: correct largest-available block selection
- [ ] Banker safety algorithm: correct safe/unsafe determination
- [ ] Banker resource request: correct grant/deny decision
- [ ] FCFS disk scheduling: correct FCFS seek order
- [ ] SSTF disk scheduling: correct shortest-seek-time order
- [ ] SCAN: correct elevator algorithm direction
- [ ] C-SCAN: correct circular scan behavior
- [ ] All engines have unit tests with edge cases (empty input, single process, etc.)
- [ ] AI explains engine results in natural language

**Tests Required:**
- Each algorithm: 5+ test cases (normal, edge, boundary)
- Known correct outputs (manually verified or reference implementation)
- Performance: large inputs complete in <1s
- Integration: engine result → AI explanation → verify explanation references result

**Database Migrations:**
- None (engines are stateless computation)

---

## MVP Completion

**Phases 0-7 represent the MVP.** The product should now demonstrate:

> Upload syllabus → parse course structure → generate high-quality content → generate accurate diagrams → interact with diagrams → run deterministic academic algorithms → AI explanations

**MVP Success Criteria:**
- [ ] Operating Systems syllabus successfully compiled
- [ ] Course structure (units, topics) extracted and editable
- [ ] Content generated for 10+ topics with source references
- [ ] Diagrams generated for 5+ topics (state machines, flowcharts, etc.)
- [ ] Diagrams interactive (zoom, pan, inspect)
- [ ] CPU scheduling problem solved correctly with Gantt visualization
- [ ] Page replacement problem solved correctly
- [ ] No critical bugs preventing core workflow
- [ ] Documentation updated to reflect implementation

---

## Phase 8 — Practice (Post-MVP)

**Goal:** Generate practice questions and track attempts.

**Deliverables:**
- Question generation (MCQ, short answer, long answer, numerical, coding)
- Question bank storage
- Question attempt tracking
- Scoring logic
- Practice history

**Deferred until MVP complete.**

---

## Phase 9 — Exam Evaluation (Post-MVP)

**Goal:** Evaluate student answers against rubrics using AI.

**Deliverables:**
- Rubric definition
- Answer evaluation
- Feedback generation
- Score breakdown
- Concept coverage analysis

**Deferred until MVP complete.**

---

## Phase 10 — PYQ Intelligence (Post-MVP)

**Goal:** Analyze previous-year question papers for preparation insights.

**Deliverables:**
- PYQ ingestion
- Question extraction
- Topic mapping
- Frequency/recency/difficulty analytics
- Preparation priority recommendations

**Deferred until MVP complete.**

---

## Phase 11 — Student Model (Post-MVP)

**Goal:** Personalized learning recommendations based on progress.

**Deliverables:**
- Mastery tracking
- Weak area identification
- Revision history
- Next-topic recommendations

**Deferred until MVP complete.**

---

## Phase 12 — AI Tutor (Post-MVP)

**Goal:** Interactive course-aware tutoring.

**Deliverables:**
- Course-aware conversational tutor
- Multi-depth explanations
- On-demand diagram generation
- On-demand practice generation
- Prerequisite guidance

**Deferred until MVP complete.**

---

## Phase 13 — Product Polish (Post-MVP)

**Goal:** Refine visual design and user experience.

**Deliverables:**
- Final visual system
- Illustrations
- Animation polish
- Responsive UX improvements
- Accessibility audit and fixes
- Performance optimization

**Deferred until MVP complete.**

---

## Phase 14 — Evaluation (Post-MVP)

**Goal:** Establish quality assurance systems.

**Deliverables:**
- Golden dataset for OS content
- AI regression test suite
- Diagram validation suite
- Numerical regression tests
- Code execution tests (where applicable)

**Deferred until MVP complete.**

---

## Phase 15 — Production (Post-MVP)

**Goal:** Production-ready deployment and operations.

**Deliverables:**
- Vercel deployment configuration
- Observability (logging, error tracking, metrics)
- Rate limiting
- Response caching
- AI cost monitoring and alerts
- Security hardening (CSP, CORS, input sanitization)
- Automated backups (Supabase)
- Incident response plan

**Deferred until MVP complete.**

---

## Implementation Notes

### Phase Dependencies

- Phase 2 depends on Phase 1 (foundation)
- Phase 3 depends on Phase 2 (documents for syllabus parsing)
- Phase 4 depends on Phases 2-3 (documents, topics for content generation)
- Phase 5 depends on Phase 4 (content may inform diagrams)
- Phase 6 depends on Phase 5 (diagrams must exist to be interactive)
- Phase 7 is independent (can develop in parallel with 5-6)

### Parallel Work Opportunities

After Phase 3 (structure established):
- Academic engines (Phase 7) can develop independently
- Diagram engine (Phase 5) can develop independently
- Content generation (Phase 4) can proceed

### Testing Strategy

Each phase must include:
- Unit tests for business logic
- Integration tests for API endpoints (where applicable)
- At least one end-to-end test for critical user flow
- Documentation updates

Do not proceed to next phase until current phase acceptance criteria are met.

---
