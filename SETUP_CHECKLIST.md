# Setup Checklist for Course Compiler

## Phase 1 ✅ Complete
- [x] Next.js 16.4.0 with App Router
- [x] TypeScript strict mode
- [x] Tailwind CSS 4.3.3
- [x] Supabase Auth integration
- [x] Landing page and dashboard
- [x] All tests passing

## Phase 2 ✅ Core Complete, ⚠️ Extraction Deferred

### ✅ Completed Infrastructure
- [x] Course CRUD operations (create, read, update, delete)
- [x] Document upload to Supabase Storage
- [x] Document metadata tracking
- [x] File validation (PDF, 50MB max)
- [x] Document list UI with status badges
- [x] Upload UI with progress and error handling
- [x] Database migrations for courses, documents, document_chunks
- [x] API endpoints following documented contracts
- [x] 31 unit tests passing
- [x] TypeScript compilation passing
- [x] Production build successful

### ⚠️ Deferred (Not Blocking)
- [ ] PDF text extraction (requires pdf-parse library)
- [ ] Document chunking (~800 tokens, 100 overlap)
- [ ] Processing status automation (endpoint exists, no logic)
- [ ] Duplicate file prevention
- [ ] Download button UI

## Your Action Items

### 1. Create Supabase Project
- [ ] Go to https://supabase.com/dashboard
- [ ] Click "New Project"
- [ ] Choose organization and region
- [ ] Set database password (save it!)
- [ ] Wait for project to finish provisioning (~2 minutes)

### 2. Get Credentials
- [ ] From project dashboard, go to Settings → API
- [ ] Copy "Project URL" (looks like `https://xxxxx.supabase.co`)
- [ ] Copy "anon public" key (starts with `eyJ...`)

### 3. Configure Environment
- [ ] Copy `.env.example` to `.env.local`
- [ ] Paste your Project URL as `NEXT_PUBLIC_SUPABASE_URL`
- [ ] Paste your anon key as `NEXT_PUBLIC_SUPABASE_ANON_KEY`

### 4. Apply Database Migrations
```bash
# Install Supabase CLI (if not installed)
npm install -g supabase

# Initialize Supabase in project
supabase init

# Link to your project
supabase link --project-ref your_project_ref

# Push migrations
supabase db push
```

**Alternative:** Copy SQL from `supabase/migrations/*.sql` and run manually in Supabase SQL Editor

### 5. Create Storage Bucket
- [ ] In Supabase Dashboard, go to Storage
- [ ] Click "Create a new bucket"
- [ ] Name: `course-documents`
- [ ] Set to **Private** (not public!)
- [ ] Click "Create bucket"

### 6. Configure Storage Policies
Go to Storage → course-documents → Policies → Add Policy

**Upload Policy:**
```sql
CREATE POLICY "Users can upload to their own folder"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'course-documents' AND
  (storage.foldername(name))[1] = auth.uid()::text
);
```

**Read Policy:**
```sql
CREATE POLICY "Users can read their own course files"
ON storage.objects FOR SELECT
TO authenticated
USING (
  bucket_id = 'course-documents' AND
  (storage.foldername(name))[1] = auth.uid()::text
);
```

**Delete Policy:**
```sql
CREATE POLICY "Users can delete their own course files"
ON storage.objects FOR DELETE
TO authenticated
USING (
  bucket_id = 'course-documents' AND
  (storage.foldername(name))[1] = auth.uid()::text
);
```

### 7. Test the Application
```bash
# Install dependencies (if not done)
npm install

# Run dev server
npm run dev
```

- [ ] Visit http://localhost:3000
- [ ] Click "Sign Up" and create account
- [ ] Verify email (check console logs if email not configured)
- [ ] Click "Get Started" to go to dashboard
- [ ] Click "Create New Course"
- [ ] Fill in title and description, click "Create Course"
- [ ] Click on course card to view detail page
- [ ] Click "Upload Document" and select a PDF file (< 50MB)
- [ ] Verify document appears in list with "pending" status
- [ ] Try deleting the document

### 8. Verify Everything Works
```bash
# Run tests
npm test -- --run

# Type check
npm run typecheck

# Build for production
npm run build
```

All should pass! ✅

## What You Should See

### Dashboard
- Empty state with "Create your first course" message
- After creating: List of course cards with title, description, subject, status

### Course Detail Page
- Course header with title and status badge
- "Course Materials" section with upload button
- After upload: Document list showing filename, size, status
- "Course Information" sidebar with metadata
- "Edit Course" and "Delete Course" buttons

### Upload Behavior
- Click "Upload Document" → file picker opens
- Select PDF → upload starts
- Success → document appears in list immediately
- Error → red error message displayed
- File validation: only PDF, max 50MB

## Troubleshooting

### "Missing Supabase environment variables"
- Check `.env.local` exists and has correct values
- Restart dev server after adding env vars

### "Failed to fetch courses" or "Failed to upload"
- Check Supabase project is running (not paused)
- Verify anon key is correct (not service_role key!)
- Check browser console for specific error

### Storage upload fails
- Verify `course-documents` bucket exists
- Check storage policies are created
- Verify bucket is set to **Private**

### Migrations fail
- Check database password is correct
- Try running SQL manually in Supabase SQL Editor
- Ensure you're linked to correct project

### Build/test failures
- Run `npm install` to ensure dependencies installed
- Check Node.js version (needs 18+)
- Clear `.next` folder: `rm -rf .next` (or `rmdir /s .next` on Windows)

## Optional: Email Configuration

By default, Supabase sends verification emails. For development:

**Option 1:** Check server logs for magic links
```bash
# In Supabase Dashboard → Authentication → Email Templates
# Disable email confirmation requirement
```

**Option 2:** Configure email provider
```bash
# In Supabase Dashboard → Settings → Auth
# Configure SMTP settings for production email
```

## What's Next?

After completing setup:
- ✅ You have a working course and document management system
- ✅ Users can sign up, create courses, upload PDFs
- ⚠️ PDF extraction not implemented (deferred)
- 🚀 Ready to start Phase 3: Syllabus Compiler

### To Add PDF Extraction Later
1. Install dependency: `npm install pdf-parse`
2. Implement extraction logic in `lib/services/document.service.ts`
3. Add chunking algorithm (~800 tokens, 100 overlap)
4. Update `/api/documents/[documentId]/process/route.ts`
5. Add extraction tests

See `PHASE_2_REPORT.md` for detailed implementation notes.

---

**Questions?** Check these files:
- `README.md` — Project overview
- `PHASE_1_REPORT.md` — Phase 1 implementation details
- `PHASE_2_REPORT.md` — Phase 2 implementation details
- `docs/` — Architecture and API documentation
