# Database Design

PostgreSQL is the source of truth for persistent application state.

## Schema Overview

The schema supports single-user course ownership. Supabase Auth manages user identity; this schema references it via `user_id`.

```text
User (Supabase Auth)
 └── Course
      ├── Documents
      │    └── Document Chunks
      ├── Units
      │    └── Topics
      │         └── Concepts (optional taxonomy refinement)
      ├── Content (generated AI content)
      ├── Diagrams (generated visual content)
      ├── Questions (practice questions)
      └── Progress (student mastery tracking)
```

## Detailed Schema

### users
Managed by Supabase Auth. Reference via `auth.users(id)`.

---

### courses
Stores course metadata and structure.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | uuid | PRIMARY KEY, DEFAULT gen_random_uuid() | Course identifier |
| user_id | uuid | NOT NULL, REFERENCES auth.users(id) ON DELETE CASCADE | Owner |
| title | text | NOT NULL | Course name |
| description | text | NULL | Optional course description |
| subject | text | NULL | Subject area (e.g., "Operating Systems") |
| status | text | NOT NULL, DEFAULT 'draft' | draft, active, archived |
| created_at | timestamptz | NOT NULL, DEFAULT now() | Creation timestamp |
| updated_at | timestamptz | NOT NULL, DEFAULT now() | Last update timestamp |

**Indexes:**
- `idx_courses_user_id` on `user_id`
- `idx_courses_status` on `status`

**RLS Policy:** Users can only access their own courses (`user_id = auth.uid()`).

---

### documents
Stores uploaded course materials.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | uuid | PRIMARY KEY, DEFAULT gen_random_uuid() | Document identifier |
| course_id | uuid | NOT NULL, REFERENCES courses(id) ON DELETE CASCADE | Parent course |
| filename | text | NOT NULL | Original filename |
| storage_path | text | NOT NULL, UNIQUE | Supabase Storage path |
| mime_type | text | NOT NULL | File MIME type |
| file_size | integer | NOT NULL | Size in bytes |
| status | text | NOT NULL, DEFAULT 'pending' | pending, processing, completed, failed |
| error_message | text | NULL | Error details if status=failed |
| extracted_text | text | NULL | Extracted plain text content |
| metadata | jsonb | NULL | Page count, author, etc. |
| created_at | timestamptz | NOT NULL, DEFAULT now() | Upload timestamp |
| processed_at | timestamptz | NULL | Processing completion timestamp |

**Indexes:**
- `idx_documents_course_id` on `course_id`
- `idx_documents_status` on `status`

**RLS Policy:** Inherit course ownership via `course_id`.

---

### document_chunks
Stores chunked document content for retrieval.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | uuid | PRIMARY KEY, DEFAULT gen_random_uuid() | Chunk identifier |
| document_id | uuid | NOT NULL, REFERENCES documents(id) ON DELETE CASCADE | Parent document |
| content | text | NOT NULL | Chunk text content |
| embedding | vector(768) | NULL | pgvector embedding (optional) |
| metadata | jsonb | NOT NULL, DEFAULT '{}' | Page number, section, position |
| created_at | timestamptz | NOT NULL, DEFAULT now() | Creation timestamp |

**Indexes:**
- `idx_document_chunks_document_id` on `document_id`
- `idx_document_chunks_embedding` on `embedding` USING `ivfflat` (create after sufficient data)

**RLS Policy:** Inherit document ownership via `document_id`.

**Notes:**
- Embedding dimension depends on chosen model (768 for many models; adjust as needed).
- IVFFlat index should be created after ~1000 rows for performance.

---

### units
Top-level course structure (e.g., "Unit 1: Process Management").

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | uuid | PRIMARY KEY, DEFAULT gen_random_uuid() | Unit identifier |
| course_id | uuid | NOT NULL, REFERENCES courses(id) ON DELETE CASCADE | Parent course |
| title | text | NOT NULL | Unit name |
| description | text | NULL | Optional unit description |
| order_index | integer | NOT NULL | Display order (0-based) |
| created_at | timestamptz | NOT NULL, DEFAULT now() | Creation timestamp |
| updated_at | timestamptz | NOT NULL, DEFAULT now() | Last update timestamp |

**Indexes:**
- `idx_units_course_id` on `course_id`
- `idx_units_course_order` on `(course_id, order_index)`

**Constraints:**
- `UNIQUE(course_id, order_index)`

**RLS Policy:** Inherit course ownership.

---

### topics
Individual learning topics within units.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | uuid | PRIMARY KEY, DEFAULT gen_random_uuid() | Topic identifier |
| unit_id | uuid | NOT NULL, REFERENCES units(id) ON DELETE CASCADE | Parent unit |
| course_id | uuid | NOT NULL, REFERENCES courses(id) ON DELETE CASCADE | Parent course (denormalized) |
| title | text | NOT NULL | Topic name |
| description | text | NULL | Optional topic description |
| order_index | integer | NOT NULL | Display order within unit |
| created_at | timestamptz | NOT NULL, DEFAULT now() | Creation timestamp |
| updated_at | timestamptz | NOT NULL, DEFAULT now() | Last update timestamp |

**Indexes:**
- `idx_topics_unit_id` on `unit_id`
- `idx_topics_course_id` on `course_id`
- `idx_topics_unit_order` on `(unit_id, order_index)`

**Constraints:**
- `UNIQUE(unit_id, order_index)`

**RLS Policy:** Inherit course ownership via `course_id`.

**Notes:**
- `course_id` is denormalized for faster queries and simpler RLS.

---

### topic_prerequisites
Defines prerequisite relationships between topics.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | uuid | PRIMARY KEY, DEFAULT gen_random_uuid() | Relationship identifier |
| topic_id | uuid | NOT NULL, REFERENCES topics(id) ON DELETE CASCADE | Dependent topic |
| prerequisite_topic_id | uuid | NOT NULL, REFERENCES topics(id) ON DELETE CASCADE | Required topic |
| created_at | timestamptz | NOT NULL, DEFAULT now() | Creation timestamp |

**Indexes:**
- `idx_prerequisites_topic_id` on `topic_id`
- `idx_prerequisites_prerequisite_id` on `prerequisite_topic_id`

**Constraints:**
- `UNIQUE(topic_id, prerequisite_topic_id)`
- `CHECK(topic_id != prerequisite_topic_id)` (no self-prerequisites)

**RLS Policy:** Inherit topic ownership.

---

### content
AI-generated structured content for topics.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | uuid | PRIMARY KEY, DEFAULT gen_random_uuid() | Content identifier |
| topic_id | uuid | NOT NULL, REFERENCES topics(id) ON DELETE CASCADE | Parent topic |
| course_id | uuid | NOT NULL, REFERENCES courses(id) ON DELETE CASCADE | Parent course (denormalized) |
| content_data | jsonb | NOT NULL | ConceptContent JSON (see content-schema.md) |
| prompt_version | text | NULL | Prompt version identifier |
| model_version | text | NULL | AI model identifier |
| source_references | jsonb | NULL | Array of source document/chunk references |
| created_at | timestamptz | NOT NULL, DEFAULT now() | Generation timestamp |
| updated_at | timestamptz | NOT NULL, DEFAULT now() | Last regeneration timestamp |

**Indexes:**
- `idx_content_topic_id` on `topic_id`
- `idx_content_course_id` on `course_id`

**Constraints:**
- `UNIQUE(topic_id)` (one content per topic; regenerate updates in place)

**RLS Policy:** Inherit course ownership via `course_id`.

**Notes:**
- `content_data` follows ConceptContent schema (see `07-content-schema.md`).
- Application validates JSON structure; database stores as JSONB for flexibility.

---

### diagrams
AI-generated semantic diagrams.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | uuid | PRIMARY KEY, DEFAULT gen_random_uuid() | Diagram identifier |
| topic_id | uuid | NULL, REFERENCES topics(id) ON DELETE CASCADE | Associated topic (optional) |
| course_id | uuid | NOT NULL, REFERENCES courses(id) ON DELETE CASCADE | Parent course |
| title | text | NOT NULL | Diagram title |
| dsl_data | jsonb | NOT NULL | Academic Diagram DSL JSON (see diagram-dsl.md) |
| diagram_type | text | NOT NULL | Type from DSL (flowchart, state-machine, etc.) |
| prompt_version | text | NULL | Prompt version identifier |
| model_version | text | NULL | AI model identifier |
| created_at | timestamptz | NOT NULL, DEFAULT now() | Generation timestamp |
| updated_at | timestamptz | NOT NULL, DEFAULT now() | Last update timestamp |

**Indexes:**
- `idx_diagrams_topic_id` on `topic_id`
- `idx_diagrams_course_id` on `course_id`
- `idx_diagrams_type` on `diagram_type`

**RLS Policy:** Inherit course ownership via `course_id`.

**Notes:**
- `dsl_data` follows Academic Diagram DSL (see `09-diagram-dsl.md`).
- Multiple diagrams per topic allowed (e.g., multiple views of same concept).

---

### questions
Practice questions for topics.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | uuid | PRIMARY KEY, DEFAULT gen_random_uuid() | Question identifier |
| topic_id | uuid | NOT NULL, REFERENCES topics(id) ON DELETE CASCADE | Associated topic |
| course_id | uuid | NOT NULL, REFERENCES courses(id) ON DELETE CASCADE | Parent course (denormalized) |
| question_type | text | NOT NULL | mcq, short_answer, long_answer, numerical, coding |
| question_data | jsonb | NOT NULL | Question content and metadata |
| answer_data | jsonb | NOT NULL | Correct answer(s) and rubric |
| difficulty | text | NULL | easy, medium, hard |
| created_at | timestamptz | NOT NULL, DEFAULT now() | Generation timestamp |

**Indexes:**
- `idx_questions_topic_id` on `topic_id`
- `idx_questions_course_id` on `course_id`
- `idx_questions_type` on `question_type`

**RLS Policy:** Inherit course ownership via `course_id`.

---

### question_attempts
Student attempts at practice questions.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | uuid | PRIMARY KEY, DEFAULT gen_random_uuid() | Attempt identifier |
| question_id | uuid | NOT NULL, REFERENCES questions(id) ON DELETE CASCADE | Question |
| user_id | uuid | NOT NULL, REFERENCES auth.users(id) ON DELETE CASCADE | Student |
| answer_data | jsonb | NOT NULL | Student's submitted answer |
| score | numeric(5,2) | NULL | Score (0-100 or points) |
| feedback | text | NULL | AI evaluation feedback |
| created_at | timestamptz | NOT NULL, DEFAULT now() | Attempt timestamp |

**Indexes:**
- `idx_attempts_question_id` on `question_id`
- `idx_attempts_user_id` on `user_id`
- `idx_attempts_user_question` on `(user_id, question_id, created_at DESC)`

**RLS Policy:** Users can only access their own attempts (`user_id = auth.uid()`).

---

### progress
Tracks student learning progress per topic.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | uuid | PRIMARY KEY, DEFAULT gen_random_uuid() | Progress identifier |
| user_id | uuid | NOT NULL, REFERENCES auth.users(id) ON DELETE CASCADE | Student |
| topic_id | uuid | NOT NULL, REFERENCES topics(id) ON DELETE CASCADE | Topic |
| course_id | uuid | NOT NULL, REFERENCES courses(id) ON DELETE CASCADE | Course (denormalized) |
| status | text | NOT NULL, DEFAULT 'not_started' | not_started, in_progress, completed |
| mastery_score | numeric(5,2) | NULL | Estimated mastery (0-100) |
| last_reviewed_at | timestamptz | NULL | Last review timestamp |
| created_at | timestamptz | NOT NULL, DEFAULT now() | First interaction timestamp |
| updated_at | timestamptz | NOT NULL, DEFAULT now() | Last update timestamp |

**Indexes:**
- `idx_progress_user_topic` on `(user_id, topic_id)`
- `idx_progress_course_id` on `course_id`

**Constraints:**
- `UNIQUE(user_id, topic_id)`

**RLS Policy:** Users can only access their own progress (`user_id = auth.uid()`).

---

## Deferred Tables

The following tables are not required for MVP (Phases 0-7) but are documented for future implementation:

### concepts (optional)
Fine-grained taxonomy within topics. Defer unless required.

### exams, exam_attempts
Formal exam evaluation. Defer to Phase 9.

### pyqs, pyq_questions
Previous-year question intelligence. Defer to Phase 10.

---

## Row Level Security (RLS)

All tables with `course_id` or `user_id` must have RLS enabled.

### Ownership Rules

1. **Course ownership:** `courses.user_id = auth.uid()`
2. **Inherited ownership:** Tables with `course_id` inherit ownership via join to courses
3. **Personal data:** `progress`, `question_attempts` filtered by `user_id = auth.uid()`

### Example RLS Policies

```sql
-- courses table
ALTER TABLE courses ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own courses"
  ON courses FOR SELECT
  USING (user_id = auth.uid());

CREATE POLICY "Users can create their own courses"
  ON courses FOR INSERT
  WITH CHECK (user_id = auth.uid());

-- inherited ownership example (topics)
CREATE POLICY "Users can view topics from their courses"
  ON topics FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM courses
      WHERE courses.id = topics.course_id
      AND courses.user_id = auth.uid()
    )
  );
```

---

## Design Rules

- Use UUID primary keys for all entities.
- Add `created_at` and `updated_at` timestamps where mutations occur.
- Use foreign keys with `ON DELETE CASCADE` for parent-child relationships.
- Add indexes based on documented access patterns (joins, filters, sorts).
- Use database constraints for invariants that must never be violated (UNIQUE, CHECK).
- Keep generated AI content (`content`, `diagrams`) separate from canonical course structure (`units`, `topics`).
- Store source references with generated content using JSONB arrays.
- Version prompts/models with simple text fields; avoid complex version control.
- Use JSONB for flexible structured data (content, diagrams, question data).
- Denormalize `course_id` on child tables for simpler RLS and faster queries.

---

## Vector Data

Use pgvector for semantic retrieval only where justified:
- `document_chunks.embedding` for content retrieval
- Do not embed every text field

**Embedding Strategy:**
- Chunk size: 500-1000 tokens with 100 token overlap
- Embedding model: configurable (dimension: 768 or 1536)
- Index: IVFFlat after ~1000 vectors (lists=100 recommended)
- Similarity: cosine distance
- Top-k: 5-10 chunks for content generation context

---

## Schema Changes

Database schema is a contract. A code change that alters the schema must:
1. Update this document
2. Create a migration file
3. Test migration up/down
4. Update TypeScript types

Migrations are the executable source of truth.
