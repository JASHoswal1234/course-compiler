# API Contracts

API contracts are versioned application boundaries. Frontend and backend agents must use these contracts instead of inventing endpoint formats.

## Foundations

### Authentication

All endpoints require authentication via Supabase Auth.

**Authorization:**
- Bearer token in `Authorization` header
- Format: `Authorization: Bearer <supabase_jwt>`
- Invalid/expired tokens return 401 Unauthorized
- Resource access violations return 403 Forbidden

### Common Error Response

```typescript
interface ApiError {
  error: {
    code: string;          // machine-readable error code
    message: string;       // human-readable message
    details?: unknown;     // optional structured details
  };
}
```

**HTTP Status Codes:**
- `200 OK` — Success
- `201 Created` — Resource created
- `400 Bad Request` — Validation error
- `401 Unauthorized` — Missing/invalid auth
- `403 Forbidden` — Insufficient permissions
- `404 Not Found` — Resource does not exist
- `409 Conflict` — Resource conflict (duplicate, constraint violation)
- `422 Unprocessable Entity` — Semantic validation error
- `500 Internal Server Error` — Server error

**Example Error:**
```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid course title",
    "details": {
      "field": "title",
      "issue": "Title must be between 1 and 200 characters"
    }
  }
}
```

### Pagination

List endpoints support cursor-based pagination.

**Query Parameters:**
- `limit` (optional, default 20, max 100)
- `cursor` (optional, opaque pagination token)

**Response Envelope:**
```typescript
interface PaginatedResponse<T> {
  data: T[];
  pagination: {
    nextCursor: string | null;
    hasMore: boolean;
  };
}
```

### Long-Running Operations

Operations that may take >5 seconds return a processing status immediately.

**Status Values:**
- `pending` — Queued, not started
- `processing` — In progress
- `completed` — Successfully finished
- `failed` — Error occurred

**Polling Pattern:**
Client polls resource status endpoint until `completed` or `failed`.

---

## Course API

### Create Course

```
POST /api/courses
```

**Request:**
```typescript
interface CreateCourseRequest {
  title: string;           // 1-200 chars, required
  description?: string;    // optional
  subject?: string;        // optional, e.g., "Operating Systems"
}
```

**Response:** `201 Created`
```typescript
interface CreateCourseResponse {
  course: {
    id: string;
    title: string;
    description: string | null;
    subject: string | null;
    status: 'draft' | 'active' | 'archived';
    createdAt: string;     // ISO 8601
    updatedAt: string;
  };
}
```

### Get Course

```
GET /api/courses/:courseId
```

**Response:** `200 OK`
```typescript
interface GetCourseResponse {
  course: {
    id: string;
    title: string;
    description: string | null;
    subject: string | null;
    status: 'draft' | 'active' | 'archived';
    createdAt: string;
    updatedAt: string;
  };
}
```

### Update Course

```
PATCH /api/courses/:courseId
```

**Request:**
```typescript
interface UpdateCourseRequest {
  title?: string;
  description?: string;
  subject?: string;
  status?: 'draft' | 'active' | 'archived';
}
```

**Response:** `200 OK` (same as GetCourseResponse)

### Delete Course

```
DELETE /api/courses/:courseId
```

**Response:** `200 OK`
```typescript
interface DeleteCourseResponse {
  success: true;
}
```

**Notes:**
- Cascade deletes all related entities (units, topics, content, diagrams, etc.)
- Deletes associated files from Supabase Storage

---

## Documents API

### Upload Document

```
POST /api/courses/:courseId/documents
```

**Request:** `multipart/form-data`
- `file` — File upload (PDF, PPT, DOC, DOCX)
- `filename` — Optional override filename

**Response:** `201 Created`
```typescript
interface UploadDocumentResponse {
  document: {
    id: string;
    courseId: string;
    filename: string;
    mimeType: string;
    fileSize: number;        // bytes
    status: 'pending';       // always pending on upload
    createdAt: string;
  };
}
```

**Validation:**
- Max file size: 50 MB
- Allowed types: `application/pdf`, `application/vnd.ms-powerpoint`, `application/vnd.openxmlformats-officedocument.presentationml.presentation`, `application/msword`, `application/vnd.openxmlformats-officedocument.wordprocessingml.document`

### Get Document

```
GET /api/documents/:documentId
```

**Response:** `200 OK`
```typescript
interface GetDocumentResponse {
  document: {
    id: string;
    courseId: string;
    filename: string;
    mimeType: string;
    fileSize: number;
    status: 'pending' | 'processing' | 'completed' | 'failed';
    errorMessage: string | null;
    metadata: Record<string, unknown> | null;
    createdAt: string;
    processedAt: string | null;
  };
}
```

### Process Document

```
POST /api/documents/:documentId/process
```

Initiates extraction of text and chunking.

**Response:** `200 OK`
```typescript
interface ProcessDocumentResponse {
  document: {
    id: string;
    status: 'processing';
  };
}
```

**Notes:**
- Returns immediately with `processing` status
- Poll GET `/api/documents/:documentId` for completion

---

## Syllabus API

### Parse Syllabus

```
POST /api/courses/:courseId/syllabus/parse
```

AI-powered syllabus extraction. Requires at least one completed document.

**Request:**
```typescript
interface ParseSyllabusRequest {
  documentIds?: string[];  // optional, uses all if omitted
}
```

**Response:** `200 OK`
```typescript
interface ParseSyllabusResponse {
  status: 'processing';
  message: string;
}
```

**Notes:**
- Long-running operation
- Poll GET `/api/courses/:courseId/structure` for results

### Get Course Structure

```
GET /api/courses/:courseId/structure
```

**Response:** `200 OK`
```typescript
interface GetCourseStructureResponse {
  units: Array<{
    id: string;
    title: string;
    description: string | null;
    orderIndex: number;
    topics: Array<{
      id: string;
      title: string;
      description: string | null;
      orderIndex: number;
    }>;
  }>;
}
```

### Update Topic

```
PATCH /api/topics/:topicId
```

**Request:**
```typescript
interface UpdateTopicRequest {
  title?: string;
  description?: string;
  orderIndex?: number;
}
```

**Response:** `200 OK`
```typescript
interface UpdateTopicResponse {
  topic: {
    id: string;
    title: string;
    description: string | null;
    orderIndex: number;
    updatedAt: string;
  };
}
```

---

## Content API

### Generate Content

```
POST /api/topics/:topicId/content/generate
```

Generates structured content for a topic using AI.

**Request:**
```typescript
interface GenerateContentRequest {
  includeExamples?: boolean;      // default true
  includeCode?: boolean;          // default false
  includeDiagram?: boolean;       // default false (separate endpoint)
}
```

**Response:** `200 OK`
```typescript
interface GenerateContentResponse {
  status: 'processing';
  contentId: string;
}
```

**Notes:**
- Poll GET `/api/topics/:topicId/content` for completion

### Get Content

```
GET /api/topics/:topicId/content
```

**Response:** `200 OK`
```typescript
interface GetContentResponse {
  content: {
    id: string;
    topicId: string;
    data: ConceptContent;        // see content-schema.md
    promptVersion: string | null;
    modelVersion: string | null;
    createdAt: string;
    updatedAt: string;
  } | null;
}
```

**Notes:**
- Returns `null` if content not yet generated

### Regenerate Content Section

```
POST /api/content/:contentId/regenerate
```

**Request:**
```typescript
interface RegenerateContentRequest {
  section: 'definition' | 'simpleExplanation' | 'technicalExplanation' | 'examples' | 'algorithm' | 'examAnswer';
}
```

**Response:** `200 OK`
```typescript
interface RegenerateContentResponse {
  status: 'processing';
}
```

---

## Diagram API

Defined in MVP Phase 5. Deferred specification until diagram engine implementation.

---

## Practice API

Defined in MVP Phase 8. Deferred specification until practice feature implementation.

---

## Implementation Notes

### Shared TypeScript/Zod Contracts

API schemas should be defined in shared modules:

```
/lib/schemas/
  api/
    course.ts          # Course API types + Zod
    document.ts        # Document API types + Zod
    content.ts         # Content API types + Zod
```

**Pattern:**
```typescript
// Example: /lib/schemas/api/course.ts
import { z } from 'zod';

export const CreateCourseRequestSchema = z.object({
  title: z.string().min(1).max(200),
  description: z.string().optional(),
  subject: z.string().optional(),
});

export type CreateCourseRequest = z.infer<typeof CreateCourseRequestSchema>;
```

### Validation Rules

- Validate all request bodies with Zod schemas
- Return 400 Bad Request with field-level errors on validation failure
- Sanitize user input (trim strings, normalize whitespace)
- Validate resource ownership before operations (403 if unauthorized)

### Response Consistency

- Always return JSON
- Use camelCase for field names
- Use ISO 8601 for timestamps
- Null vs undefined: use `null` for absent optional fields in responses
- Boolean success flags only for delete operations

---
