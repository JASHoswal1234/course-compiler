# Course Compiler

An AI-native course compiler that transforms syllabi and course materials into structured, interactive learning systems.

## Getting Started

### Prerequisites

- Node.js 18+ (currently using 22.18.0)
- npm or pnpm
- Supabase account (for authentication and database)
- Gemini API key (for AI features, Phase 4+)

### Installation

1. **Install dependencies:**

```bash
npm install
```

2. **Set up environment variables:**

Copy `.env.example` to `.env.local`:

```bash
cp .env.example .env.local
```

Then fill in the required values in `.env.local`.

### Supabase Setup

1. Go to [https://supabase.com](https://supabase.com) and create a new project
2. Once your project is created, go to **Project Settings > API**
3. Copy the following values to your `.env.local`:
   - `NEXT_PUBLIC_SUPABASE_URL`: Your project URL
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`: Your anon/public key

4. **Apply database migrations:**
```bash
supabase link --project-ref your_project_ref
supabase db push
```

5. **Create storage bucket:**
   - Go to Storage in Supabase Dashboard
   - Create bucket named `course-documents` (set to Private)
   - Apply storage RLS policies (see `SETUP_CHECKLIST.md`)

See `SETUP_CHECKLIST.md` for detailed setup instructions.

### Development

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to view the application.

### Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm start` - Start production server
- `npm run lint` - Run ESLint
- `npm run typecheck` - Run TypeScript type checking
- `npm test` - Run unit tests with Vitest
- `npm run test:e2e` - Run end-to-end tests with Playwright

### Project Structure

```
course-compiler/
├── app/                    # Next.js App Router pages
│   ├── api/               # API routes
│   │   ├── courses/      # Course CRUD endpoints
│   │   └── documents/    # Document endpoints
│   ├── auth/              # Authentication pages
│   ├── dashboard/         # Dashboard and course pages
│   ├── layout.tsx         # Root layout
│   ├── page.tsx           # Landing page
│   └── globals.css        # Global styles
├── components/            # Reusable React components
│   ├── dashboard/        # Dashboard components
│   └── course/           # Course and document components
├── lib/                   # Shared libraries
│   ├── schemas/          # Zod validation schemas
│   ├── services/         # Business logic layer
│   ├── supabase/         # Supabase client configuration
│   └── env.ts            # Environment variable validation
├── supabase/             # Supabase migrations
│   └── migrations/       # SQL migration files
├── tests/                # Test files
│   ├── unit/            # Unit tests
│   └── e2e/             # End-to-end tests
└── docs/                # Project documentation
```

### Project Status

**Phase 1 ✅ Complete**
- Next.js with App Router and TypeScript strict mode
- Tailwind CSS styling
- Supabase Auth integration
- Landing page and dashboard shell
- Testing infrastructure (Vitest, Playwright)
- All tests passing

**Phase 2 ✅ Core Complete**
- Course CRUD operations (create, read, update, delete)
- Document upload to Supabase Storage (PDF, 50MB max)
- Document list with status tracking
- File validation (client + server)
- Database migrations for courses, documents, document_chunks
- 31 unit tests passing
- Production build successful

**Phase 2 ⚠️ Deferred**
- PDF text extraction (requires pdf-parse library)
- Document chunking (requires extraction)
- Duplicate file prevention

See `PHASE_2_REPORT.md` for detailed implementation status.

**Next Steps: Phase 3**
- AI provider interface (Gemini)
- Syllabus parsing and extraction
- Unit and topic entities
- Course structure UI

### Requires User Setup

- ⏸️ Supabase project creation and migrations
- ⏸️ Storage bucket configuration
- ⏸️ Gemini API key (for Phase 3+)

## Documentation

Complete documentation in `/docs`:

- `AGENTS.md` - Development guidelines
- `SETUP_CHECKLIST.md` - Step-by-step setup guide
- `PHASE_1_REPORT.md` - Phase 1 implementation report
- `PHASE_2_REPORT.md` - Phase 2 implementation report
- `docs/00-product.md` - Product vision
- `docs/02-architecture.md` - System architecture
- `docs/03-tech-stack.md` - Technology stack
- `docs/04-database.md` - Database schema
- `docs/05-api-contracts.md` - API specifications
- `docs/14-roadmap.md` - Implementation roadmap
- `docs/IMPLEMENTATION_READINESS.md` - Implementation status

## License

Private project - All rights reserved
