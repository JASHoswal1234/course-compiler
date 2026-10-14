import { GeminiProvider } from './gemini-provider';
import type { AIProvider } from './provider';

/**
 * Create an AI provider instance
 * Currently only supports Gemini, but architecture allows future providers
 */
export function createAIProvider(): AIProvider {
  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey) {
    throw new Error('GEMINI_API_KEY environment variable is required');
  }

  return new GeminiProvider({
    apiKey,
    defaultModel: process.env.GEMINI_MODEL || 'gemini-3.8-flash',
    timeout: 60000,
    maxRetries: 3,
    retryDelay: 1000,
  });
}

export * from './provider';
export { GeminiProvider } from './gemini-provider';
