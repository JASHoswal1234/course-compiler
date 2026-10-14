import { GoogleGenerativeAI, TaskType } from '@google/generative-ai';
import type { z } from 'zod';
import type {
  AIProvider,
  AIProviderConfig,
  AIProviderError,
  GenerateRequest,
  GenerateResponse,
  StructuredGenerateRequest,
  StructuredGenerateResponse,
  EmbedRequest,
  EmbedResponse,
} from './provider';
import { AIProviderError as AIError } from './provider';

export class GeminiProvider implements AIProvider {
  private client: GoogleGenerativeAI;
  private config: Required<AIProviderConfig>;

  constructor(config: AIProviderConfig) {
    this.client = new GoogleGenerativeAI(config.apiKey);
    this.config = {
      apiKey: config.apiKey,
      defaultModel: config.defaultModel || 'gemini-3.8-flash',
      timeout: config.timeout || 60000,
      maxRetries: config.maxRetries || 3,
      retryDelay: config.retryDelay || 1000,
      baseUrl: config.baseUrl || '',
    };
  }

  async generate(request: GenerateRequest): Promise<GenerateResponse> {
    const model = this.client.getGenerativeModel({
      model: request.model || this.config.defaultModel,
    });

    try {
      const prompt = request.systemPrompt
        ? `${request.systemPrompt}\n\n${request.prompt}`
        : request.prompt;

      const result = await this.withRetry(async () => {
        const response = await model.generateContent({
          contents: [{ role: 'user', parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: request.temperature,
            maxOutputTokens: request.maxTokens,
            stopSequences: request.stopSequences,
          },
        });

        return response;
      });

      const text = result.response.text();
      const usage = result.response.usageMetadata;

      return {
        text,
        usage: usage
          ? {
              promptTokens: usage.promptTokenCount || 0,
              completionTokens: usage.candidatesTokenCount || 0,
              totalTokens: usage.totalTokenCount || 0,
            }
          : undefined,
        model: request.model || this.config.defaultModel,
        finishReason: this.mapFinishReason(result.response.candidates?.[0]?.finishReason),
      };
    } catch (error) {
      throw this.mapError(error);
    }
  }

  async generateStructured<T>(
    request: StructuredGenerateRequest<T>
  ): Promise<StructuredGenerateResponse<T>> {
    const model = this.client.getGenerativeModel({
      model: request.model || this.config.defaultModel,
    });

    let lastError: AIProviderError | null = null;

    // Retry up to maxRetries times for validation errors
    for (let attempt = 0; attempt < this.config.maxRetries; attempt++) {
      try {
        const prompt = request.systemPrompt
          ? `${request.systemPrompt}\n\n${request.prompt}\n\nRespond with valid JSON only.`
          : `${request.prompt}\n\nRespond with valid JSON only.`;

        const result = await this.withRetry(async () => {
          const response = await model.generateContent({
            contents: [{ role: 'user', parts: [{ text: prompt }] }],
            generationConfig: {
              temperature: request.temperature,
              maxOutputTokens: request.maxTokens,
              responseMimeType: 'application/json',
            },
          });

          return response;
        });

        const text = result.response.text();
        const usage = result.response.usageMetadata;

        // Parse and validate JSON
        let parsed: unknown;
        try {
          parsed = JSON.parse(text);
        } catch (parseError) {
          throw new AIError(
            'Failed to parse AI response as JSON',
            'VALIDATION_ERROR',
            true,
            { text, parseError }
          );
        }

        // Validate against schema
        const validated = request.schema.safeParse(parsed);
        if (!validated.success) {
          // Log detailed validation errors for debugging (without full content in production)
          console.error('Schema validation failed:', {
            attempt: attempt + 1,
            issues: validated.error.issues.map((issue) => ({
              path: issue.path.join('.'),
              message: issue.message,
              code: issue.code,
              expected: 'expected' in issue ? issue.expected : undefined,
              received: 'received' in issue ? issue.received : undefined,
            })),
            // Only log sample of data in production to avoid log bloat
            dataSample: process.env.NODE_ENV === 'production' 
              ? `${JSON.stringify(parsed).substring(0, 200)}...`
              : JSON.stringify(parsed, null, 2),
          });
          
          throw new AIError(
            'AI response failed schema validation',
            'VALIDATION_ERROR',
            true,
            { errors: validated.error.issues, data: parsed }
          );
        }

        return {
          data: validated.data,
          usage: usage
            ? {
                promptTokens: usage.promptTokenCount || 0,
                completionTokens: usage.candidatesTokenCount || 0,
                totalTokens: usage.totalTokenCount || 0,
              }
            : undefined,
          model: request.model || this.config.defaultModel,
        };
      } catch (error) {
        const mappedError = this.mapError(error);
        lastError = mappedError;

        // Only retry validation errors
        if (mappedError.code === 'VALIDATION_ERROR' && attempt < this.config.maxRetries - 1) {
          await this.delay(this.config.retryDelay * Math.pow(2, attempt));
          continue;
        }

        throw mappedError;
      }
    }

    throw (
      lastError ||
      new AIError('Structured generation failed after retries', 'UNKNOWN', false)
    );
  }

  async embed(request: EmbedRequest): Promise<EmbedResponse | null> {
    // Use gemini-embedding-001 with 768 output dimensions to match database schema
    // gemini-embedding-001 returns 3072 dimensions by default but supports
    // Matryoshka Representation Learning (MRL) for configurable output dimensions
    const model = this.client.getGenerativeModel({
      model: request.model || 'gemini-embedding-001',
    });

    try {
      const results = await Promise.all(
        request.texts.map(async (text) => {
          // The @google/generative-ai SDK types don't include outputDimensionality
          // but the API supports it. Cast to any to pass the parameter.
          const result = await model.embedContent({
            content: { role: 'user', parts: [{ text }] },
            taskType: TaskType.RETRIEVAL_DOCUMENT,
            outputDimensionality: 768, // Match database vector(768) column
          } as any);
          return result.embedding.values;
        })
      );

      return {
        embeddings: results,
        model: request.model || 'gemini-embedding-001',
        dimension: results[0]?.length || 768,
      };
    } catch (error) {
      throw this.mapError(error);
    }
  }

  private async withRetry<T>(fn: () => Promise<T>): Promise<T> {
    let lastError: Error | null = null;

    for (let attempt = 0; attempt < this.config.maxRetries; attempt++) {
      try {
        return await fn();
      } catch (error) {
        lastError = error as Error;
        const mappedError = this.mapError(error);

        // Only retry if error is retryable
        if (!mappedError.retryable || attempt === this.config.maxRetries - 1) {
          throw mappedError;
        }

        // Exponential backoff
        await this.delay(this.config.retryDelay * Math.pow(2, attempt));
      }
    }

    throw lastError;
  }

  private mapError(error: unknown): AIProviderError {
    if (error instanceof AIError) {
      return error;
    }

    const err = error as any;
    const message = err.message || 'Unknown error';

    // Map Gemini-specific errors
    if (message.includes('API key')) {
      return new AIError('Invalid API key', 'AUTHENTICATION', false, err);
    }

    if (message.includes('quota') || message.includes('limit')) {
      return new AIError('Rate limit or quota exceeded', 'RATE_LIMIT', true, err);
    }

    if (message.includes('timeout')) {
      return new AIError('Request timeout', 'TIMEOUT', true, err);
    }

    if (message.includes('network') || message.includes('ECONNREFUSED')) {
      return new AIError('Network error', 'NETWORK_ERROR', true, err);
    }

    if (err.status === 400) {
      return new AIError('Invalid request', 'INVALID_REQUEST', false, err);
    }

    if (err.status === 429) {
      return new AIError('Rate limit exceeded', 'RATE_LIMIT', true, err);
    }

    if (err.status === 500 || err.status === 503) {
      return new AIError('Service unavailable', 'MODEL_ERROR', true, err);
    }

    return new AIError(message, 'UNKNOWN', false, err);
  }

  private mapFinishReason(
    reason?: string
  ): 'stop' | 'length' | 'error' {
    if (!reason || reason === 'STOP') return 'stop';
    if (reason === 'MAX_TOKENS') return 'length';
    return 'error';
  }

  private delay(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}
