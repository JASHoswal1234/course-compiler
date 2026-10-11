import { describe, it, expect } from 'vitest';
import { z } from 'zod';
import { AIProviderError } from '@/lib/ai/provider';

describe('AI Provider', () => {
  describe('AIProviderError', () => {
    it('should create error with correct properties', () => {
      const error = new AIProviderError('Test error', 'RATE_LIMIT', true, { detail: 'test' });

      expect(error.message).toBe('Test error');
      expect(error.code).toBe('RATE_LIMIT');
      expect(error.retryable).toBe(true);
      expect(error.details).toEqual({ detail: 'test' });
      expect(error.name).toBe('AIProviderError');
    });

    it('should handle non-retryable errors', () => {
      const error = new AIProviderError('Auth failed', 'AUTHENTICATION', false);

      expect(error.retryable).toBe(false);
      expect(error.code).toBe('AUTHENTICATION');
    });
  });

  describe('Schema Validation', () => {
    it('should validate structured output schema', () => {
      const testSchema = z.object({
        title: z.string(),
        count: z.number(),
      });

      const validData = { title: 'Test', count: 5 };
      const result = testSchema.safeParse(validData);

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.title).toBe('Test');
        expect(result.data.count).toBe(5);
      }
    });

    it('should reject invalid structured output', () => {
      const testSchema = z.object({
        title: z.string(),
        count: z.number(),
      });

      const invalidData = { title: 'Test', count: 'not a number' };
      const result = testSchema.safeParse(invalidData);

      expect(result.success).toBe(false);
    });
  });
});
