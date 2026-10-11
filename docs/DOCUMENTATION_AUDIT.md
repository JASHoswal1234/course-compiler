# Documentation Audit Report

**Date:** October 9, 2026  
**Scope:** All documentation in `/docs` and `AGENTS.md`  
**Focus:** Identify contradictions, missing decisions, blockers, and unnecessary complexity

---

## Executive Summary

The documentation suite demonstrates a clear, coherent product vision with strong architectural principles. The separation between AI reasoning and deterministic computation is well-defined. The diagram engine vision is ambitious but grounded in semantic representation.

**Overall Assessment:** Documentation is largely production-ready with a few critical clarifications needed before implementation begins.

**Recommended First Phase:** Phase 1 (Foundation) with parallel preparation work on diagram DSL validation schemas.

---

## Critical Issues (Must Fix Before Coding)

### 1. Missing Detailed Database Schema

**Location:** `04-database.md`  
**Issue:** The document lists entity names and relationships but lacks column definitions, data types, constraints, and indexes.

**Impact:** Backend agents cannot implement database migrations or service layer without concrete schema definitions.

**Required Action:**
- Define complete table schemas with columns, types, nullability, defaults
- Document foreign key relationships explicitly
- Specify indexes for access patterns
- Define constraints (unique, check, etc.)
- Clarify which fields are JSON vs relational
- Document where `pgvector` embeddings live (document_chunks.embedding?)

**Blocker Level:** 🔴 Critical — Required for Phase 2+

---

### 2. Missing Concrete API Request/Response Schemas

**Location:** `05-api-contracts.md`  
**Issue:** Endpoints are listed but request bodies, response shapes, error formats, and validation rules are not defined.

**Impact:** Frontend and backend agents cannot build consistent API contracts without shared TypeScript/Zod schemas.

**Required Action:**
- Define exact request/response shapes for each endpoint using TypeScript types or JSON schema
- Specify error response format (status codes, error codes, messages)
- Document authentication headers/tokens
- Define pagination patterns for list endpoints
- Specify long-running operation tracking format
- Create shared `@/lib/schemas` or similar for API contracts

**Blocker Level:** 🔴 Critical — Required for Phase 3+

---

### 3. Incomplete Diagram DSL Validation Rules

**Location:** `09-diagram-dsl.md`  
**Issue:** DSL structure is defined but validation rules are vague ("diagram-specific constraints" is not actionable).

**Impact:** Diagram agents cannot implement validators without knowing exact constraints for each diagram type.

**Required Action:**
- Define required fields for each diagram type (state-machine, flowchart, gantt, etc.)
- Document valid `kind` values for nodes per diagram type
- Specify connection constraints (e.g., trees cannot have cycles, state machines require start states)
- Define animation step validation rules
- Create example DSL instances for all 11 initial diagram types
- Document how to extend the DSL with new diagram types

**Blocker Level:** 🟡 Important — Required for Phase 5

---

### 4. Missing Retrieval Strategy Details

**Location:** `06-ai-architecture.md`  
**Issue:** Retrieval is mentioned as "prefer user-provided material" but chunking strategy, embedding model, similarity threshold, and context window management are undefined.

**Impact:** AI agents cannot implement retrieval without concrete decisions.

**Required Action:**
- Specify chunking strategy (size, overlap, boundaries)
- Choose initial embedding model (text-embedding-004? other?)
- Define similarity search parameters (top-k, threshold)
- Document context window budget allocation (system prompt vs retrieval vs generation)
- Specify metadata filtering strategy (topic-scoped? course-scoped?)
- Define fallback behavior when retrieval returns nothing

**Blocker Level:** 🟡 Important — Required for Phase 4

---

### 5. Ambiguous "AI Provider Abstraction" Interface

**Location:** `06-ai-architecture.md`  
**Issue:** Provider abstraction is required but the interface contract is not defined.

**Impact:** AI agents don't know what methods the abstraction must expose.

**Required Action:**
- Define TypeScript interface for `AIProvider`
- Specify method signatures: `generate()`, `generateStructured()`, `embed()`, etc.
- Document error handling contract (retries, rate limits, timeouts)
- Define streaming vs non-streaming interfaces
- Specify token counting/cost tracking interface
- Clarify if chat history is managed by provider or application

**Blocker Level:** 🟡 Important — Required for Phase 4

---

## Important Issues (Address During Implementation)

### 6. No Decision on Document Parsing Libraries

**Location:** `03-tech-stack.md` mentions "appropriate parsers" but no libraries chosen  
**Impact:** Phase 2 document processing cannot start without parser selection

**Recommendation:**
- Research and select libraries for:
  - PDF: pdf-parse, pdf.js, or similar
  - PPT: officegen-pptx, or cloud-based API
  - DOC: mammoth, docx, or similar
- Document chosen libraries in tech-stack.md with license verification
- Plan fallback for unsupported formats

**Priority:** Medium — address in Phase 2

---

### 7. Testing Strategy Incomplete

**Location:** `03-tech-stack.md`, `12-evaluation.md`  
**Issue:** Testing tools mentioned but no concrete test architecture, coverage targets, or CI integration plan

**Recommendation:**
- Define unit test coverage target (80%? 90%?)
- Choose test runner (Jest, Vitest)
- Define integration test boundaries (API layer? service layer?)
- Specify Playwright test coverage (critical flows only)
- Document AI evaluation suite architecture (dataset format, metrics, regression detection)
- Plan CI/CD pipeline for automated test execution

**Priority:** Medium — address in Phase 1 foundation

---

### 8. No Observability/Monitoring Plan

**Location:** `01-requirements.md` mentions observability; not detailed elsewhere  
**Issue:** Production deployment (Phase 15) needs observability but no tooling chosen

**Recommendation:**
- Choose logging solution (Pino? Winston? native console with structured logs?)
- Choose error tracking (Sentry? custom?)
- Choose metrics/analytics (Supabase built-in? PostHog? Plausible?)
- Define what to log (AI calls, errors, latency, cost)
- Document log retention and cost implications
- Defer tooling installation until Phase 14-15

**Priority:** Low — defer until Phase 14-15

---

### 9. Authentication & Authorization Rules Undefined

**Location:** `05-api-contracts.md` mentions "authenticate and authorize" but no rules defined  
**Issue:** Backend agents need clear authorization logic

**Recommendation:**
- Define resource ownership rules (users own courses, courses own content)
- Specify public vs private access patterns
- Document API key/session token format (Supabase JWT?)
- Clarify if courses can have multiple owners/collaborators (future scope?)
- Define admin roles if applicable
- Document authorization check implementation pattern (middleware? service layer?)

**Priority:** High — address in Phase 1-2

---

### 10. Diagram Layout Engine Not Selected

**Location:** `10-rendering-system.md` mentions ELK/Dagre but not chosen  
**Issue:** Phase 5 diagram rendering cannot proceed without layout decisions

**Recommendation:**
- Test ELK and Dagre with example academic diagrams
- Evaluate layout quality for trees, graphs, state machines, sequences
- Document chosen library with justification
- Plan fallback manual positioning for diagram types that don't fit automatic layout
- Address this before Phase 5 begins

**Priority:** Medium — address before Phase 5

---

### 11. Content Schema Zod Implementation Missing

**Location:** `07-content-schema.md` defines JSON structure but not TypeScript/Zod  
**Issue:** Content generation cannot validate without schemas

**Recommendation:**
- Create `@/lib/schemas/content.ts` with Zod schemas for `ConceptContent`
- Define partial schemas for optional fields
- Add unit tests for schema validation edge cases
- Document schema versioning strategy if content persists across versions
- Implement alongside Phase 4

**Priority:** High — required for Phase 4

---

### 12. No Decision on Async Job System

**Location:** `02-architecture.md` mentions "start simple; introduce job system when required"  
**Issue:** Unclear when to trigger this decision

**Recommendation:**
- Start with synchronous operations in Phase 2-4
- Introduce job queue if any operation takes >30s or >60s consistently
- Document threshold for moving to async (latency? request timeout? UX requirement?)
- When needed, evaluate: Supabase Edge Functions, Inngest, BullMQ, or simple database-backed queue
- Defer until actual bottleneck observed

**Priority:** Low — defer until needed

---

## Decisions Requiring User Input

### 13. Gemini Model Version & Configuration

**Question:** Which Gemini model version should be used initially?  
**Context:** `gemini-1.5-pro`, `gemini-1.5-flash`, `gemini-2.0-flash-exp` have different cost/quality tradeoffs

**Required Input:**
- Preferred model for content generation
- Preferred model for diagram planning
- Preferred model for evaluation (can be different)
- Temperature, top-p, top-k settings
- Max tokens per generation
- Budget/cost constraints

---

### 14. Course Collaboration Model

**Question:** Should courses be single-user owned or support collaboration?  
**Context:** Impacts database schema, authorization, and sharing features

**Options:**
- A) Single user owns each course (simpler MVP)
- B) Courses can have multiple collaborators with roles
- C) Courses can be shared read-only

**Recommendation:** Choose A for MVP, plan schema extension for B in future

---

### 15. Diagram Editing Scope

**Question:** How deep should diagram editing go in MVP?  
**Context:** `10-rendering-system.md` mentions "edit labels" but scope unclear

**Options:**
- A) View-only diagrams (no editing)
- B) Edit labels only
- C) Add/remove/move nodes and edges
- D) Full diagram editor like Excalidraw

**Recommendation:** Choose B for Phase 6, plan C for post-MVP

---

### 16. Initial OS Syllabus Source

**Question:** Will you provide the actual OS syllabus document for initial testing?  
**Context:** Phase 3 needs real syllabus input to validate extraction

**Required Input:**
- Actual OS syllabus PDF/DOC
- Sample lecture slides/notes
- Sample previous-year question papers

---

### 17. Deployment Target

**Question:** Where will production application be deployed?  
**Context:** Affects Phase 15 deployment planning

**Options:**
- A) Vercel (natural Next.js host)
- B) Netlify
- C) Self-hosted VPS
- D) Other

**Recommendation:** Choose A (Vercel) for simplicity with Supabase integration

---

## Security Concerns

### 18. File Upload Security

**Location:** `04-database.md`, Phase 2  
**Concern:** No mention of file validation, virus scanning, or size limits

**Recommendation:**
- Define max file size (10MB? 50MB?)
- Validate file types (magic numbers, not just extensions)
- Implement size limits in Supabase Storage policies
- Consider virus scanning for production (ClamAV? cloud service?)
- Document allowed MIME types

---

### 19. AI Prompt Injection Risk

**Location:** `06-ai-architecture.md`  
**Concern:** User-provided syllabus/documents could contain adversarial prompts

**Recommendation:**
- Document prompt injection mitigation strategy
- Use structured output schemas to constrain AI responses
- Validate all AI output before persistence
- Sanitize user-provided content in retrieval context
- Log suspicious AI behaviors

---

### 20. Rate Limiting & Cost Controls

**Location:** Not documented  
**Concern:** No protection against runaway AI costs or abuse

**Recommendation:**
- Define per-user rate limits (requests/hour, tokens/day)
- Implement cost caps per course/user
- Add request throttling in API layer
- Monitor total daily spend with alerts
- Document in Phase 15 (Production)

---

## Unnecessary Complexity Warnings

### 21. Avoid LangChain (Good Decision)

**Location:** `03-tech-stack.md` explicitly forbids LangChain  
**Assessment:** ✅ Correct decision. LangChain adds unnecessary abstraction overhead for this use case.

---

### 22. Simple Prompt Versioning

**Location:** `06-ai-architecture.md` mentions prompt versioning  
**Warning:** Don't over-engineer this. A simple `promptVersion: "v1"` field in database is sufficient for MVP.

**Recommendation:** Store version string with generated content; don't build complex version control system

---

### 23. Multiple Renderers May Be Premature

**Location:** `10-rendering-system.md` plans SVG, React Flow, and possible Canvas renderers  
**Warning:** Three rendering targets increase complexity significantly

**Recommendation:**
- Start with SVG for static diagrams only in Phase 5
- Add React Flow for interactive diagrams in Phase 6
- Defer Canvas renderer until performance bottleneck proven

---

## Architectural Strengths

### ✅ Clear AI Boundaries
The separation between AI reasoning and deterministic computation is excellent and well-documented.

### ✅ Modular Provider Abstraction
AI provider abstraction allows future flexibility without vendor lock-in.

### ✅ Semantic DSL First
Building diagrams from semantic representation rather than pixel coordinates is the correct approach.

### ✅ Source Grounding Emphasis
Prioritizing course material over generic AI knowledge improves accuracy.

### ✅ Academic Engine Determinism
Separating numerical algorithms from AI explanations ensures correctness.

### ✅ Quality-First Mindset
Emphasis on evaluation, regression testing, and golden datasets will prevent quality drift.

---

## Documentation Consistency Analysis

### Consistent Elements
- Product vision aligns across all documents
- AI safety boundaries consistently enforced
- Diagram pipeline consistently described
- Tech stack choices align with architectural constraints

### Minor Inconsistencies

**A) MVP Definition Varies**
- `01-requirements.md` says MVP ends at "academic engine/diagram stage"
- `14-roadmap.md` says MVP is Phases 0-7
- **Resolution:** These align; Phase 7 is academic engines. No conflict.

**B) Theme Names**
- `10-rendering-system.md` defines: Sketch, Clean, Exam, Presentation
- No other document references these themes
- **Resolution:** Not a conflict; themes are rendering concern only. Consider reducing to 2 themes (Sketch + Clean) for MVP.

**C) PYQ Scope**
- `00-product.md` emphasizes PYQ intelligence prominently
- `01-requirements.md` pushes PYQ to post-MVP
- `14-roadmap.md` places PYQ in Phase 10
- **Resolution:** Consistent — PYQ is important but not MVP. No conflict.

---

## Recommended Implementation Sequence

### Phase 0 (Already Complete)
✅ Documentation suite exists

**Add before starting code:**
- Detailed database schema with columns/types
- API request/response TypeScript/Zod contracts
- AI provider interface definition

---

### Phase 1: Foundation (Start Here)
**Deliver:**
- Next.js 14+ app with App Router
- TypeScript strict mode configuration
- Tailwind CSS + shadcn/ui setup
- Supabase project initialization
- Authentication with Supabase Auth
- Environment variable configuration (.env.local)
- ESLint + Prettier
- Testing setup (Vitest/Jest + Playwright)
- Basic project structure:
  ```
  /app
  /components
  /lib
    /schemas
    /services
    /ai
    /diagram
  /tests
  ```

**Success Criteria:**
- Empty authenticated app deploys
- User can sign up/sign in
- Tests run successfully
- TypeScript compiles without errors

---

### Phase 2: Documents (Foundation Complete → Start This)
**Pre-work:** Define complete database schema (Issue #1)

**Deliver:**
- Course CRUD operations
- File upload to Supabase Storage
- Document entity with processing status
- Basic extraction (text-only; defer advanced parsing)
- File security validation

---

### Phase 3: Syllabus Compiler
**Pre-work:** Define API contracts (Issue #2)

**Deliver:**
- Syllabus parsing with AI extraction
- Unit/topic/subtopic hierarchy
- Editable course structure UI
- Knowledge graph data model
- Prerequisite relationships

---

### Phase 4: AI Content
**Pre-work:**
- Define AI provider interface (Issue #5)
- Define retrieval strategy (Issue #4)
- Implement content schemas with Zod (Issue #11)

**Deliver:**
- Basic retrieval from uploaded documents
- Structured content generation
- ConceptContent with validation
- Source reference tracking
- Regeneration capability

---

### Phase 5: Diagram Engine
**Pre-work:**
- Define diagram DSL validation rules (Issue #3)
- Select layout engine (Issue #10)
- Create DSL example library for all types

**Deliver:**
- Academic Diagram DSL TypeScript types + Zod
- DSL validator
- AI diagram planner
- Automatic layout with chosen engine
- SVG renderer only (defer React Flow)

---

### Phase 6: Diagram Interaction
**Deliver:**
- React Flow integration
- Zoom/pan/select
- Node inspection
- Label editing only (defer full editing)
- Sketch theme only (defer other themes)
- Basic animation (highlight nodes/edges)

---

### Phase 7: Academic Engines
**Deliver:**
- CPU scheduling (FCFS, SJF, RR, Priority)
- Page replacement (FIFO, LRU, Optimal)
- Memory allocation (First/Best/Worst Fit)
- Banker's algorithm (safety check + request)
- Disk scheduling (FCFS, SSTF, SCAN, C-SCAN)
- Unit tests for all engines
- Visualization data generation

**Success Criteria:** MVP complete — working OS course generation system

---

## Files Requiring Updates

### Before Implementation Starts:

1. **`04-database.md`** — Add complete schema definitions
2. **`05-api-contracts.md`** — Add TypeScript/Zod contract examples
3. **`06-ai-architecture.md`** — Add provider interface, retrieval strategy details
4. **`09-diagram-dsl.md`** — Add validation rules, examples for all types
5. **`03-tech-stack.md`** — Add document parser choices, testing tool choices

### During Implementation:

6. **`13-agent-workflow.md`** — Add code structure conventions as they emerge
7. **`14-roadmap.md`** — Update phase status as completed

---

## Summary

**Documentation Quality:** High  
**Critical Blockers:** 5 (schema definitions, API contracts, DSL validation, retrieval strategy, AI interface)  
**Important Issues:** 7 (parsers, testing, observability, auth, layout, content schemas, async jobs)  
**User Decisions Needed:** 5 (Gemini config, collaboration model, editing scope, syllabus source, deployment)  
**Security Concerns:** 3 (file upload, prompt injection, rate limits)

**Verdict:** Documentation is architecturally sound and ready for implementation after addressing the 5 critical blockers. The product vision is clear, ambitious, and achievable. The emphasis on correctness, semantic representation, and AI boundaries sets this apart from generic AI wrappers.

**Recommended Next Step:** Address critical blockers #1, #2, #5 (database schema, API contracts, AI provider interface) in a single documentation update pass, then begin Phase 1 implementation.

---

**End of Audit Report**
