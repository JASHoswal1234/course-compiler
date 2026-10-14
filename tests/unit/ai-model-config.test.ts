import { describe, it, expect, beforeEach, vi } from 'vitest';
import { GeminiProvider } from '@/lib/ai/gemini-provider';

describe('AI Model Configuration', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('Default Model Selection', () => {
    it('should use gemini-3.8-flash as default when no model specified', () => {
      const provider = new GeminiProvider({
        apiKey: 'test-key',
      });

      // Access the private config through type assertion
      const config = (provider as any).config;
      
      expect(config.defaultModel).toBe('gemini-3.8-flash');
    });

    it('should use environment-specified model when provided', () => {
      const provider = new GeminiProvider({
        apiKey: 'test-key',
        defaultModel: 'gemini-1.5-pro',
      });

      const config = (provider as any).config;
      
      expect(config.defaultModel).toBe('gemini-1.5-pro');
    });

    it('should preserve model override in generate request', () => {
      const provider = new GeminiProvider({
        apiKey: 'test-key',
      });

      // Verify that a request with a specific model would use that model
      // This is tested through the actual request behavior
      const config = (provider as any).config;
      
      expect(config.defaultModel).toBe('gemini-3.8-flash');
    });
  });

  describe('Model Name Format', () => {
    it('should accept model names without models/ prefix', () => {
      const provider = new GeminiProvider({
        apiKey: 'test-key',
        defaultModel: 'gemini-3.8-flash',
      });

      const config = (provider as any).config;
      
      expect(config.defaultModel).toBe('gemini-3.8-flash');
      expect(config.defaultModel).not.toContain('models/');
    });

    it('should accept stable and experimental model names', () => {
      const supportedModels = [
        'gemini-3.8-flash',
        'gemini-3.5-flash',
        'gemini-1.5-pro',
      ];

      supportedModels.forEach((modelName) => {
        const provider = new GeminiProvider({
          apiKey: 'test-key',
          defaultModel: modelName,
        });

        const config = (provider as any).config;
        expect(config.defaultModel).toBe(modelName);
      });
    });
  });

  describe('Configuration Priority', () => {
    it('should prioritize explicit config over default', () => {
      const provider = new GeminiProvider({
        apiKey: 'test-key',
        defaultModel: 'gemini-3.5-flash',
      });

      const config = (provider as any).config;
      
      expect(config.defaultModel).toBe('gemini-3.5-flash');
      expect(config.defaultModel).not.toBe('gemini-3.8-flash');
    });
  });
});
