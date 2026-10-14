# AI Architecture

## Goal

Use AI for reasoning, synthesis, explanation, classification, generation, and personalization while keeping trusted operations deterministic.

## Provider Abstraction

```text
AIProvider (interface)
├── GeminiProvider (initial)
├── OpenRouterProvider (future)
└── MockProvider (testing)
```

The application must depend on the interface, not a provider-specific SDK throughout the codebase.

### AIProvider Interface

```typescript
interface AIProvider {
  /**
   * Generate text completion
   */
  generate(request: GenerateRequest): Promise<GenerateResponse>;

  /**
   * Generate structured output validated against a Zod schema
   */
  generateStructured<T>(request: StructuredGenerateRequest<T>): Promise<StructuredGenerateResponse<T>>;

  /**
   * Generate embeddings (optional capability)
   * Returns null if provider does not support embeddings
   */
  embed?(request: EmbedRequest): Promise<EmbedResponse | null>;
}

interface GenerateRequest {
  prompt: string;
  systemPrompt?: string;
  temperature?: number;        // 0.0-2.0, default provider-specific
  maxTokens?: number;          // default provider-specific
  stopSequences?: string[];
  model?: string;              // override default model
}

interface GenerateResponse {
  text: string;
  usage?: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
  };
  model: string;               // actual model used
  finishReason: 'stop' | 'length' | 'error';
}

interface StructuredGenerateRequest<T> {
  prompt: string;
  systemPrompt?: string;
  schema: z.ZodSchema<T>;      // Zod schema for validation
  temperature?: number;
  maxTokens?: number;
  model?: string;
}

interface StructuredGenerateResponse<T> {
  data: T;                     // validated structured output
  usage?: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
  };
  model: string;
}

interface EmbedRequest {
  texts: string[];             // batch embedding support
  model?: string;
}

interface EmbedResponse {
  embeddings: number[][];      // array of embedding vectors
  model: string;
  dimension: number;           // embedding dimension
}
```

### Error Handling

Providers must throw typed errors:

```typescript
class AIProviderError extends Error {
  constructor(
    message: string,
    public code: AIErrorCode,
    public retryable: boolean,
    public details?: unknown
  ) {
    super(message);
  }
}

type AIErrorCode =
  | 'RATE_LIMIT'           // retryable: true
  | 'TIMEOUT'              // retryable: true
  | 'NETWORK_ERROR'        // retryable: true
  | 'INVALID_REQUEST'      // retryable: false
  | 'AUTHENTICATION'       // retryable: false
  | 'INSUFFICIENT_QUOTA'   // retryable: false
  | 'MODEL_ERROR'          // retryable: false
  | 'VALIDATION_ERROR'     // retryable: true (malformed structured output)
  | 'UNKNOWN';             // retryable: false
```

### Configuration

```typescript
interface AIProviderConfig {
  apiKey: string;
  defaultModel?: string;
  timeout?: number;              // milliseconds, default 60000
  maxRetries?: number;           // default 3
  retryDelay?: number;           // milliseconds, default 1000
  baseUrl?: string;              // for self-hosted or proxy
}
```

---

## Initial Provider: Gemini

**Model Configuration (as of October 2026):**
- Default generation model: `gemini-3.8-flash` (stable, released September 2, 2026)
- Default embedding model: `gemini-embedding-2` (stable, released April 22, 2026)
- Embedding dimensions: 768 (matches database `vector(768)` column)
- Configuration must be replaceable without code changes (env vars)

**Official Documentation:**
- Models: https://ai.google.dev/gemini-api/docs/models
- Embeddings: https://ai.google.dev/gemini-api/docs/embeddings
- Deprecations: https://ai.google.dev/gemini-api/docs/deprecations

**Deprecated Models (DO NOT USE):**
- ❌ `text-embedding-004` - Deprecated, shutdown date: January 14, 2026
- ❌ `gemini-1.5-flash` - Superseded by newer versions
- ❌ `gemini-2.5-flash` - Superseded by newer versions

**Implementation Notes:**
- Use `@google/generative-ai` SDK (version 0.24.1+)
- Map Gemini-specific errors to `AIProviderError`
- Handle rate limits with exponential backoff
- Support structured output via JSON mode with Zod validation
- Validate structured responses with Zod before returning
- Embedding model auto-normalizes output to requested dimensions (no manual normalization needed)

**Model Selection Strategy:**
- Content generation: `gemini-3.8-flash` (balanced quality + cost)
- Diagram planning: `gemini-3.8-flash` (balanced model)
- Evaluation: Higher-quality model acceptable if needed
- Extraction: Same model for consistency
- Embeddings: `gemini-embedding-2` with 768 dimensions
- Defer complex model routing until data justifies optimization

---

## Generation Pipeline

```text
Task
 ↓
Context Retrieval (if needed)
 ↓
Prompt Construction
 ↓
AIProvider.generate() or .generateStructured()
 ↓
Response
 ↓
Zod Validation (structured)
 ↓
Quality Checks (optional)
 ↓
Application Logic
 ↓
Persistence
```

---

## Retrieval Strategy

### Chunking

**Strategy:**
- Chunk size: 800 tokens (~600 words)
- Overlap: 100 tokens
- Boundaries: Prefer paragraph/section breaks
- Metadata: Preserve page number, section heading, document source

**Implementation:**
- Use simple token-based splitting initially
- Improve with semantic chunking if needed (defer until proven beneficial)

### Embedding

**Model:** Configurable via provider
- Gemini: `gemini-embedding-2` (stable, recommended, 768 dimensions)
- Dimension: 768 (matches database `vector(768)` column)
- Output dimensionality: Explicitly set to 768 in provider configuration

**Deprecated Models:**
- ❌ `text-embedding-004` - Deprecated, shutdown date: January 14, 2026
- Existing embeddings from deprecated models must be regenerated

**When to Embed:**
- Document chunks after processing
- User queries for retrieval
- Do not embed: course structure, generated content, UI text

**Migration Strategy for Deprecated Embeddings:**
If you have existing embeddings generated with `text-embedding-004`:
1. Embeddings from different models are incompatible (cannot mix in same corpus)
2. All existing document chunks must be re-processed to regenerate embeddings
3. Re-processing should be completed before January 14, 2026
4. Dimension remains 768 (no schema changes needed)
5. Regenerate by re-processing documents through the document processing pipeline

### Retrieval Parameters

**Similarity Search:**
- Algorithm: Cosine similarity (pgvector)
- Top-k: 5-10 chunks
- Threshold: 0.7 minimum similarity (tune based on results)
- Scope: Filter by `course_id` before similarity search

**Context Window Budget:**
```
System prompt:        ~1,000 tokens
Retrieval context:    ~4,000 tokens (5 chunks × 800 tokens)
Generation space:     ~2,000 tokens
Total:                ~7,000 tokens (within most model limits)
```

**Fallback:**
- If retrieval returns no results above threshold, use course structure context only
- Log retrieval failures for analysis

### Context Construction

```typescript
interface RetrievalContext {
  chunks: Array<{
    content: string;
    source: {
      documentId: string;
      filename: string;
      page?: number;
      section?: string;
    };
    similarity: number;
  }>;
  courseContext: {
    courseTitle: string;
    unitTitle: string;
    topicTitle: string;
    prerequisites?: string[];
  };
}
```

**Prompt Template Pattern:**
```
System: You are an expert educator creating content for [courseTitle].

Context from course materials:
[chunk 1 from document X, page Y]
[chunk 2 from document Z, page W]
...

Topic: [topicTitle]
Unit: [unitTitle]
Prerequisites: [prerequisite topics]

Task: [specific generation task]

Requirements: [structured output schema or guidelines]
```

---

## Prompt Versioning

**Strategy:**
- Simple string version identifier (e.g., "v1", "2024-10-v2")
- Store version with generated content in database
- Update version when prompt changes materially affect output

**Do Not:**
- Build complex prompt version control system
- Track every minor prompt tweak
- Auto-migrate old content (regenerate on demand)

**When to Version:**
- Structural changes to prompt template
- Schema changes for structured output
- Major instruction changes
- Model upgrades that change behavior

---

## Retry Strategy

Retry only recoverable failures:
- Malformed structured output → retry up to 3 times
- Transient provider errors (500, 503) → exponential backoff
- Rate limits (429) → respect retry-after header

**Do Not Retry:**
- Authentication errors (401, 403)
- Invalid request (400)
- Quota exceeded
- Semantic failures (output is valid but poor quality)

**Exponential Backoff:**
```
Retry 1: 1 second
Retry 2: 2 seconds
Retry 3: 4 seconds
Max retries: 3
```

---

## AI Safety Boundaries

AI cannot:
- Execute arbitrary database operations
- Grant permissions or modify authorization
- Make trusted calculations (use deterministic engines)
- Bypass validation
- Silently alter course structure without user confirmation
- Decide billing/authorization state

**Validation Pipeline:**
```
AI Output → Zod Schema Validation → Business Logic Validation → Persistence
```

All AI output must pass through application validation before being trusted.

---

## Cost Management

### Tracking

Store AI call metadata:

```typescript
interface AICallLog {
  id: string;
  provider: string;
  model: string;
  operation: string;           // 'generate', 'structured', 'embed'
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
  latency: number;             // milliseconds
  success: boolean;
  errorCode?: string;
  estimatedCost?: number;      // USD
  timestamp: string;
}
```

**Implementation:**
- Log all AI calls (success and failure)
- Calculate estimated cost based on model pricing
- Aggregate daily/monthly costs
- Alert on anomalies (sudden spike, quota approaching)

### Caching

**Cache Strategy:**
- Cache deterministic generations (same input → same output)
- Key: hash(prompt + model + temperature + schema)
- TTL: 7 days for content, 24 hours for extraction
- Storage: Database or Redis (defer Redis until needed)

**Do Not Cache:**
- Personalized explanations
- Evaluation feedback
- Time-sensitive content

---

## Testing

### Mock Provider

```typescript
class MockAIProvider implements AIProvider {
  // Returns predefined responses for testing
  // Simulates errors, rate limits, timeouts
  // No actual API calls or costs
}
```

**Use Cases:**
- Unit tests for services using AI
- Integration tests without API costs
- Development without API keys
- Load testing

### AI Evaluation

See `12-evaluation.md` for regression testing strategy.

---

## Future: Model Routing

A model router may later choose models by task:
- Extraction: fast/cheap model
- Explanation: balanced model
- Diagram planning: balanced model
- Evaluation: high-quality model
- Tutoring: high-quality model

**Defer Implementation** until actual quality/cost data justifies complexity.

---
