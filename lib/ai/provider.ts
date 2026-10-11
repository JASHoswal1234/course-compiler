import { z } from 'zod';

/**
 * AI Provider Interface
 * Abstraction layer for AI services (Gemini, OpenRouter, etc.)
 */

export interface GenerateRequest {
  prompt: string;
  systemPrompt?: string;
  temperature?: number; // 0.0-2.0
  maxTokens?: number;
  stopSequences?: string[];
  model?: string;
}

export interface GenerateResponse {
  text: string;
  usage?: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
  };
  model: string;
  finishReason: 'stop' | 'length' | 'error';
}

export interface StructuredGenerateRequest<T> {
  prompt: string;
  systemPrompt?: string;
  schema: z.ZodSchema<T>;
  temperature?: number;
  maxTokens?: number;
  model?: string;
}

export interface StructuredGenerateResponse<T> {
  data: T;
  usage?: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
  };
  model: string;
}

export interface EmbedRequest {
  texts: string[];
  model?: string;
}

export interface EmbedResponse {
  embeddings: number[][];
  model: string;
  dimension: number;
}

export type AIErrorCode =
  | 'RATE_LIMIT'
  | 'TIMEOUT'
  | 'NETWORK_ERROR'
  | 'INVALID_REQUEST'
  | 'AUTHENTICATION'
  | 'INSUFFICIENT_QUOTA'
  | 'MODEL_ERROR'
  | 'VALIDATION_ERROR'
  | 'UNKNOWN';

export class AIProviderError extends Error {
  constructor(
    message: string,
    public code: AIErrorCode,
    public retryable: boolean,
    public details?: unknown
  ) {
    super(message);
    this.name = 'AIProviderError';
  }
}

export interface AIProvider {
  /**
   * Generate text completion
   */
  generate(request: GenerateRequest): Promise<GenerateResponse>;

  /**
   * Generate structured output validated against a Zod schema
   */
  generateStructured<T>(
    request: StructuredGenerateRequest<T>
  ): Promise<StructuredGenerateResponse<T>>;

  /**
   * Generate embeddings (optional capability)
   * Returns null if provider does not support embeddings
   */
  embed?(request: EmbedRequest): Promise<EmbedResponse | null>;
}

export interface AIProviderConfig {
  apiKey: string;
  defaultModel?: string;
  timeout?: number; // milliseconds
  maxRetries?: number;
  retryDelay?: number; // milliseconds
  baseUrl?: string;
}
