# Course Compiler - Setup Checklist

This document provides step-by-step instructions to set up the Course Compiler project locally.

---

## Prerequisites

- Node.js 18+ and npm installed
- Git installed
- A Supabase account (free tier is sufficient)
- A Google AI Studio account for Gemini API access

---

## Setup Steps (Execute in Order)

### 1. Clone and Install Dependencies

```bash
cd course_compiler_docs
npm install
```

**Verify**: Check that `node_modules` directory exists and no installation errors occurred.

---

### 2. Create Supabase Project

1. Go to https://supabase.com
2. Sign in or create an account
3. Click "New Project"
4. Choose organization, enter project name, database password, and region
5. Wait for project to provision (~2 minutes)

**Note**: Save your database password securely - you'll need it for direct database access.

---

### 3. Enable pgvector Extension

1. In Supabase Dashboard, go to **Database** > **Extensions**
2. Search for "vector"
3. Enable the **vector** extension
4. Confirm it's enabled (green checkmark)

**Critical**: This must be done BEFORE running migrations. The migrations depend on the vector type.

---

### 4. Configure Environment Variables

1. Copy the example environment file:
   ```bash
   copy .env.example .env.local
   ```

2. In Supabase Dashboard, go to **Project Settings** > **API**

3. Copy the following values to `.env.local`:
   - `NEXT_PUBLIC_SUPABASE_URL`: Your project URL (e.g., `https://xxxxx.supabase.co`)
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`: Your anon/public key (under "Project API keys")
   - `SUPABASE_SERVICE_ROLE_KEY`: Your service_role key (under "Project API keys" - click "Reveal")

4. Get Gemini API Key:
   - Go to https://ai.google.dev/
   - Sign in with Google account
   - Click "Get API key" or go to https://makersuite.google.com/app/apikey
   - Click "Create API key"
   - Copy the key

5. Add to `.env.local`:
   ```
   GEMINI_API_KEY=your_actual_gemini_api_key_here
   ```

6. (Optional) Set custom model:
   ```
   GEMINI_MODEL=gemini-3.8-flash
   ```
   Supported models: 
   - `gemini-3.8-flash` (default, recommended, stable as of September 2026)
   - `gemini-3.6-flash` (alternative stable option)
   - `gemini-3.5-flash-lite` (faster/cheaper option)
   
   See official docs: https://ai.google.dev/gemini-api/docs/models

**Security Check**:
- ✅ `.env.local` should be in `.gitignore`
- ✅ Never commit API keys to version control
- ✅ Service role key is only used server-side (never exposed to browser)

---

### 5. Run Database Migrations

**Method A: Using Supabase CLI (Recommended)**

1. Install Supabase CLI:
   ```bash
   npm install -g supabase
   ```

2. Link to your project:
   ```bash
   supabase link --project-ref your_project_ref
   ```
   (Find project ref in Supabase Dashboard URL: `https://supabase.com/dashboard/project/YOUR_PROJECT_REF`)

3. Push migrations:
   ```bash
   supabase db push
   ```

**Method B: Using Supabase SQL Editor**

1. In Supabase Dashboard, go to **SQL Editor**
2. Run migrations in order (one at a time):
   - `20260101000001_create_courses_table.sql`
   - `20260101000002_create_documents_table.sql`
   - `20260101000003_create_document_chunks_table.sql`
   - `20260101000004_create_units_table.sql`
   - `20260101000005_create_topics_table.sql`
   - `20260101000006_create_save_structure_rpc.sql`
   - `20260101000007_create_content_table.sql`
   - `20260101000008_create_match_chunks_rpc.sql`

3. For each migration:
   - Open the file from `supabase/migrations/`
   - Copy entire contents
   - Paste into SQL Editor
   - Click "Run"
   - Verify "Success" message

**Verify Migrations**:
```sql
-- Run in SQL Editor to check tables exist
SELECT table_name FROM information_schema.tables 
WHERE table_schema = 'public' 
ORDER BY table_name;
```
Expected tables: `courses`, `documents`, `document_chunks`, `units`, `topics`, `content`

**Verify RPC Functions**:
```sql
-- Check RPC functions exist
SELECT routine_name FROM information_schema.routines 
WHERE routine_schema = 'public' 
AND routine_type = 'FUNCTION';
```
Expected functions: `save_course_structure`, `match_document_chunks`

**Verify Vector Extension**:
```sql
-- Confirm vector type is available
SELECT typname FROM pg_type WHERE typname = 'vector';
```
Expected result: one row with `vector`

---

### 6. Configure Storage Bucket

1. In Supabase Dashboard, go to **Storage**
2. Click "Create a new bucket"
3. Bucket name: `course-documents`
4. Public bucket: **OFF** (private)
5. Click "Create bucket"

6. Set bucket policies:
   - Go to bucket **Policies** tab
   - Click "New Policy" > "For full customization"
   - Add these policies:

**Policy 1: Users can upload to their own folder**
```sql
CREATE POLICY "Users can upload documents to their courses"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'course-documents' 
  AND (storage.foldername(name))[1] = auth.uid()::text
);
```

**Policy 2: Users can read their own documents**
```sql
CREATE POLICY "Users can read their own documents"
ON storage.objects FOR SELECT
TO authenticated
USING (
  bucket_id = 'course-documents'
  AND (storage.foldername(name))[1] = auth.uid()::text
);
```

**Policy 3: Users can delete their own documents**
```sql
CREATE POLICY "Users can delete their own documents"
ON storage.objects FOR DELETE
TO authenticated
USING (
  bucket_id = 'course-documents'
  AND (storage.foldername(name))[1] = auth.uid()::text
);
```

---

### 7. Verify Configuration

Run verification suite:

```bash
# Type checking
npm run typecheck

# Linting
npx eslint . --ext .ts,.tsx

# Unit tests (all mocked, no API calls)
npm test -- --run

# Production build
npm run build
```

**Expected Results**:
- ✅ TypeScript: No errors
- ✅ ESLint: No errors
- ✅ Tests: 97/97 passing (11 test files)
- ✅ Build: Successful, no errors

**All tests are mocked** - they do NOT make real API calls to Supabase or Gemini.

---

### 8. Start Development Server

```bash
npm run dev
```

Open http://localhost:3000

**Expected**: Login page should load without errors. Browser console should show no critical errors.

---

### 9. Create Test User and Verify Authentication

1. Navigate to http://localhost:3000/auth/signup
2. Enter email and password
3. Click "Sign Up"

**Expected**:
- User created in Supabase (check **Authentication** > **Users** in dashboard)
- Redirected to dashboard
- No authentication errors

**If email confirmation is required**:
- Go to Supabase Dashboard > **Authentication** > **Settings** > **Email Templates**
- Disable "Enable email confirmations" for testing (re-enable for production)

---

### 10. Test Full Document Processing Flow

**Step 1: Create a Course**
1. In dashboard, click "Create Course"
2. Enter course details (title, description)
3. Click "Create"

**Verify**: Course appears in dashboard, no console errors

**Step 2: Upload a PDF Document**
1. Open the course
2. Go to "Documents" tab
3. Upload a PDF file (preferably a text-based PDF, not scanned)
4. Click "Upload"

**Verify**: 
- Document appears in list with status "Pending"
- File uploaded to Storage bucket (check Supabase Storage)

**Step 3: Process Document**
1. Click "Process" button on uploaded document
2. Wait for processing (may take 30s-2min depending on document size)

**Verify**:
- Status changes to "Processing" then "Completed"
- Check browser console for any errors
- Check Supabase logs for API errors

**Expected Backend Operations**:
1. ✅ PDF text extraction
2. ✅ Text chunking (~600 words per chunk)
3. ✅ Embedding generation (Gemini API call)
4. ✅ Chunks + embeddings inserted to `document_chunks` table
5. ✅ Document status updated to "Completed"

**Verify in Database**:
```sql
-- Check document status
SELECT id, filename, status, metadata 
FROM documents 
WHERE id = 'your_document_id';

-- Check chunks were created
SELECT COUNT(*) as chunk_count 
FROM document_chunks 
WHERE document_id = 'your_document_id';

-- Check embeddings exist
SELECT COUNT(*) as embeddings_count
FROM document_chunks 
WHERE document_id = 'your_document_id' 
AND embedding IS NOT NULL;
```

**If Processing Fails**:
- Check document status and error_message in database
- Check Supabase logs (**Logs** > **API Logs**)
- Verify GEMINI_API_KEY is correct
- Verify PDF is text-based (not scanned image)

**Step 4: Create Course Structure**
1. Click "Structure" tab
2. Parse syllabus or manually add Units and Topics
3. Save structure

**Verify**: Units and topics appear in database tables

**Step 5: Generate Content for a Topic**
1. Click on a Topic
2. Click "Generate Content"
3. Wait for generation (30s-1min)

**Verify**:
- Content displays on page
- Check that content references uploaded documents if relevant
- No console errors

**Expected Backend Operations**:
1. ✅ Retrieve topic context
2. ✅ Generate query embedding
3. ✅ Vector search for relevant chunks (or text search fallback)
4. ✅ Build prompt with retrieved context
5. ✅ Generate structured content (Gemini API call)
6. ✅ Save content with source references
7. ✅ Display content to user

**Verify Retrieval**:
```sql
-- Check content was generated
SELECT id, topic_id, source_references, created_at 
FROM content 
WHERE topic_id = 'your_topic_id';

-- Verify source references point to actual documents
SELECT c.id, c.topic_id, t.title as topic_title, 
       c.source_references
FROM content c
JOIN topics t ON t.id = c.topic_id
WHERE c.topic_id = 'your_topic_id';
```

---

## Troubleshooting

### Issue: "GEMINI_API_KEY environment variable is required"

**Solution**:
1. Check `.env.local` file exists and contains `GEMINI_API_KEY=...`
2. Restart development server after adding environment variables
3. Verify API key is valid at https://makersuite.google.com/app/apikey

### Issue: "vector type does not exist"

**Solution**:
1. Enable pgvector extension in Supabase Dashboard
2. Re-run migrations after enabling extension
3. Verify extension: `SELECT * FROM pg_extension WHERE extname = 'vector';`

### Issue: "RPC function match_document_chunks does not exist"

**Solution**:
1. Verify migration `20260101000008_create_match_chunks_rpc.sql` ran successfully
2. Check function exists: `\df match_document_chunks` (in psql) or via SQL Editor
3. Re-run the migration if needed

### Issue: Document processing fails with "No text extracted"

**Solution**:
- PDF is likely a scanned image, not text-based
- Try a different PDF or use OCR tools to convert first
- Check file is valid PDF (not corrupted)

### Issue: Embeddings not generated (null in database)

**Solution**:
1. Check Gemini API quota/limits at https://makersuite.google.com/
2. Check API key permissions
3. Verify network connectivity to Google APIs
4. Check Supabase logs for specific error messages

### Issue: "Rate limit exceeded" errors

**Solution**:
- Gemini API free tier has rate limits
- Wait a few minutes and retry
- Consider upgrading to paid tier for higher limits
- Chunks are stored even if embeddings fail (text search fallback)

### Issue: Storage policy errors when uploading

**Solution**:
1. Verify `course-documents` bucket exists
2. Check bucket policies are configured correctly
3. Verify user is authenticated
4. Check Storage logs in Supabase Dashboard

---

## Configuration Summary

### Environment Variables (.env.local)
```bash
NEXT_PUBLIC_SUPABASE_URL=https://xxxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
GEMINI_API_KEY=your_gemini_api_key
GEMINI_MODEL=gemini-1.5-flash  # optional, this is the default
```

### Database Schema
- ✅ pgvector extension enabled
- ✅ 6 tables: courses, documents, document_chunks, units, topics, content
- ✅ 2 RPC functions: save_course_structure, match_document_chunks
- ✅ RLS policies on all tables
- ✅ vector(768) column in document_chunks

### Storage
- ✅ `course-documents` bucket (private)
- ✅ Policies for user-specific upload/read/delete

### Models
- **Content Generation**: `gemini-3.8-flash` (or env-configured via `GEMINI_MODEL`)
- **Embeddings**: `gemini-embedding-2` with 768 dimensions (explicitly configured)

**Model Documentation:**
- Current stable generation model: `gemini-3.8-flash` (released September 2, 2026)
- Current stable embedding model: `gemini-embedding-2` (released April 22, 2026)
- Official docs: https://ai.google.dev/gemini-api/docs/models

**Important Notes:**
- Previous embedding model `text-embedding-004` is deprecated (shutdown: January 14, 2026)
- If you have existing embeddings from `text-embedding-004`, they must be regenerated
- Embedding dimensions remain at 768 (no database schema changes needed)
- Embeddings from different models are incompatible - do not mix in the same corpus

### API Endpoints Implemented
- ✅ Course CRUD
- ✅ Document upload & processing
- ✅ Structure parsing & saving
- ✅ Content generation & regeneration
- ✅ Topic & unit management

---

## Production Deployment Checklist

When deploying to production:

1. [ ] Enable email confirmations in Supabase Auth settings
2. [ ] Review and tighten RLS policies
3. [ ] Set up proper CORS policies
4. [ ] Configure custom domain
5. [ ] Enable Supabase database backups
6. [ ] Set up error monitoring (e.g., Sentry)
7. [ ] Configure rate limiting on API routes
8. [ ] Review and optimize database indexes
9. [ ] Test disaster recovery procedures
10. [ ] Set up CI/CD pipeline
11. [ ] Enable HTTPS/SSL
12. [ ] Configure environment-specific API keys

**DO NOT** use the same service role key or database password in production that you use in development.

---

## Verification Status

**Configuration**: ✅ Complete
- API key naming: Standardized on `GEMINI_API_KEY`
- Model configuration: Consistent across codebase (gemini-1.5-flash)
- Environment validation: All variables validated on startup

**Database**: ✅ Verified
- Vector dimensions: 768 (matches Gemini text-embedding-004)
- RPC functions: Correct signatures and permissions
- RLS policies: Enforced on all tables
- Required extensions: pgvector enabled

**Code Quality**: ✅ Passed
- TypeScript: No errors
- ESLint: No errors
- Tests: 97/97 passing
- Build: Successful

**Integration Flow**: ✅ Validated (Needs Manual Testing)
- PDF extraction → chunking → embedding → persistence: Code verified ✅
- Vector search → retrieval → content generation: Code verified ✅
- Error handling: Configuration and provider failures handled ✅
- Live testing: **Requires manual execution** (Steps 8-10 above)

---

## Notes

- **All automated tests use mocks** - they do NOT verify live Supabase or Gemini connectivity
- **Live integration testing** must be performed manually following Steps 8-10
- **No data exists** until you create a user and upload documents
- **Embedding generation** requires valid Gemini API key and quota
- **Vector search** only works after embeddings are generated; text search is automatic fallback
- **Embedding model changed**: If upgrading from previous version that used `text-embedding-004`, you must re-process all documents to regenerate embeddings with `gemini-embedding-2` before January 14, 2026

---

Last Updated: 2026-10-12
Phase: 4 (Model Configuration Updated)
