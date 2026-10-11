# Technology Stack

## MVP Decisions

The following technology choices apply to the MVP (Phases 0-7):

- **Single-user courses:** No collaboration features initially
- **AI provider:** Gemini via provider abstraction
- **Testing:** Vitest (unit) + Playwright (e2e)
- **Deployment:** Vercel + Supabase
- **Diagram rendering:** SVG initially, React Flow for interactivity (Phase 6)
- **No Canvas renderer, job queues, LangChain, or Redis in MVP**

---

## Frontend

- Next.js 14+ (App Router)
- TypeScript (strict mode)
- Tailwind CSS
- shadcn/ui
- Framer Motion (animation where appropriate)

---

## Backend

- Next.js API Routes initially
- Domain-oriented service modules in `/lib/services`
- TypeScript for all backend code

---

## Database

- Supabase PostgreSQL
- pgvector for semantic search (document chunk embeddings)
- Row Level Security (RLS) for authorization

---

## Authentication

- Supabase Auth
- Email/password initially
- OAuth providers deferred to post-MVP

---

## Storage

- Supabase Storage
- File upload validation (type, size)
- Max file size: 50MB for MVP

---

## Validation

- Zod for all schemas (API, database, AI output)
- Shared schema definitions in `/lib/schemas`

---

## AI

- **Provider:** Gemini initially (via abstraction)
- **SDK:** `@google/generative-ai`
- **Model:** `gemini-2.5-flash` (default, stable until October 2026)
- **Alternative:** `gemini-3.5-flash` or `gemini-3.8-flash` (newer, for future migration)
- **Configuration:** Model configurable via `GEMINI_MODEL` environment variable
- **Abstraction:** AIProvider interface allows future providers (OpenRouter, etc.)
- **Embedding model:** Gemini embedding model (dimension: 768 or as specified)

**Model Selection Rationale:**
- `gemini-2.5-flash` selected for Phase 3 as it is currently stable, cost-conscious, and supported until October 2026
- Structured output support for syllabus extraction
- All AI credentials remain server-side only

**AI Provider Interface:**
```typescript
interface AIProvider {
  generate(request: GenerateRequest): Promise<GenerateResponse>;
  generateStructured<T>(request: StructuredGenerateRequest<T>): Promise<StructuredGenerateResponse<T>>;
  embed?(request: EmbedRequest): Promise<EmbedResponse | null>;
}
```

---

## Documents

**PDF Parsing:**
- Library: `pdf-parse` or `pdf.js` (choose during Phase 2 implementation)
- License verification required
- PPT/DOC parsing deferred to post-MVP

**Chunking Strategy:**
- 800 tokens per chunk (~600 words)
- 100 token overlap
- Preserve page numbers and section metadata

---

## Diagrams

- **DSL:** Custom Academic Diagram DSL (semantic, renderer-independent)
- **Validation:** Zod schemas + type-specific validators
- **Layout:** ELK or Dagre (choose during Phase 5 after testing with OS diagrams)
- **Rendering:** 
  - Phase 5: SVG renderer
  - Phase 6: React Flow for interactivity
  - No Canvas renderer in MVP
- **Themes:** Sketch theme only for MVP (defer Clean, Exam, Presentation themes)
- **Animation:** GSAP or Framer Motion (choose during Phase 6)
- **Inspiration:** Excalidraw (visual style), OpenFlowKit (interaction), Mermaid (semantics), React Flow (interactivity)

---

## Testing

- **Unit tests:** Vitest
- **Integration tests:** Vitest + Supabase test client
- **End-to-end tests:** Playwright
- **AI evaluation:** Custom suite with golden dataset (Phase 14, post-MVP)

**Coverage Targets:**
- Business logic: 80%+ unit test coverage
- API endpoints: Integration tests for all user-facing endpoints
- Critical flows: E2E tests for auth, course creation, content generation

**Test Structure:**
```
/tests
  /unit
  /integration
  /e2e
```

---

## Dependency Policy

Every new dependency must:
1. Solve a concrete problem
2. Have an acceptable license (MIT, Apache 2.0, BSD preferred)
3. Be actively maintained
4. Be documented in this file with justification

**Prohibited in MVP:**
- LangChain (unnecessary abstraction overhead)
- Redis (defer until caching requirement proven)
- Kafka (no event streaming needed)
- Pinecone (using Supabase pgvector)
- Bull/BullMQ (no job queue needed; start with synchronous operations)

**Add infrastructure only when justified by actual requirements.**

---

## Observability (Post-MVP, Phase 15)

Deferred decisions:
- Logging: Structured logs (Pino? Winston? native console?)
- Error tracking: Sentry or built-in
- Metrics: Supabase analytics or PostHog/Plausible
- AI call logging: Custom implementation tracking tokens, cost, latency

---

## Deployment

- **Hosting:** Vercel (Next.js native host)
- **Database:** Supabase (PostgreSQL + Auth + Storage)
- **CI/CD:** Vercel automatic deployments
- **Environment:** Production + Preview environments
- **Secrets:** Vercel environment variables

**Deployment Requirements:**
- Free tier sufficient for MVP development
- Upgrade to paid tiers as needed based on usage
- Monitor Supabase database size, storage, and API calls

---

## Cost Management

**Free Tier Limits (Monitor):**
- Vercel: 100GB bandwidth/month, unlimited hobby projects
- Supabase: 500MB database, 1GB storage, 2GB bandwidth/month
- Gemini: Check current API pricing and quotas

**Upgrade Triggers:**
- Database >400MB (consider cleanup or upgrade)
- Storage >800MB (consider cleanup or upgrade)
- API calls approaching quota
- Bandwidth limits

---

## Development Environment

**Required Tools:**
- Node.js 18+ (LTS recommended)
- npm or pnpm
- Git
- VS Code (recommended) with ESLint, Prettier, Tailwind CSS IntelliSense extensions
- Supabase CLI (optional, for local development)

**Environment Variables:**
```
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
GEMINI_API_KEY=
```

---

## Library Justification (To Be Documented)

As dependencies are added, document them here:

| Library | Purpose | License | Justification |
|---------|---------|---------|---------------|
| @google/generative-ai | Gemini API client | Apache 2.0 | Official SDK for AI provider |
| @supabase/supabase-js | Supabase client | MIT | Official SDK for auth/db/storage |
| zod | Schema validation | MIT | Type-safe validation throughout app |
| (TBD) | PDF parsing | (TBD) | Text extraction from documents |
| (TBD) | Diagram layout | (TBD) | Automatic node positioning |

Update this table as libraries are chosen and integrated.

---
