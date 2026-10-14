import { describe, it, expect } from 'vitest';
import {
  conceptContentSchema,
  sourceReferenceSchema,
  aiGeneratedReferenceSchema,
  exampleSchema,
  codeExampleSchema,
  generateContentRequestSchema,
  regenerateContentSectionSchema,
} from '@/lib/schemas/content';

describe('Content Schemas', () => {
  describe('sourceReferenceSchema', () => {
    it('should validate valid source reference', () => {
      const valid = {
        documentId: '123e4567-e89b-12d3-a456-426614174000',
        filename: 'syllabus.pdf',
        page: 5,
        section: 'Chapter 2',
      };

      const result = sourceReferenceSchema.safeParse(valid);
      expect(result.success).toBe(true);
    });

    it('should validate source reference without optional fields', () => {
      const valid = {
        documentId: '123e4567-e89b-12d3-a456-426614174000',
        filename: 'syllabus.pdf',
      };

      const result = sourceReferenceSchema.safeParse(valid);
      expect(result.success).toBe(true);
    });

    it('should reject invalid UUID', () => {
      const invalid = {
        documentId: 'not-a-uuid',
        filename: 'syllabus.pdf',
      };

      const result = sourceReferenceSchema.safeParse(invalid);
      expect(result.success).toBe(false);
    });
  });

  describe('exampleSchema', () => {
    it('should validate structured example with all fields', () => {
      const valid = {
        title: 'Example 1',
        description: 'This demonstrates the concept',
        explanation: 'Additional context',
      };

      const result = exampleSchema.safeParse(valid);
      expect(result.success).toBe(true);
    });

    it('should validate structured example without explanation', () => {
      const valid = {
        title: 'Example 2',
        description: 'Another demonstration',
      };

      const result = exampleSchema.safeParse(valid);
      expect(result.success).toBe(true);
    });

    it('should reject example missing required fields', () => {
      const invalid = {
        title: 'Example',
        // missing description
      };

      const result = exampleSchema.safeParse(invalid);
      expect(result.success).toBe(false);
    });
  });

  describe('codeExampleSchema', () => {
    it('should validate code example with all fields', () => {
      const valid = {
        language: 'C',
        code: 'int main() { return 0; }',
        explanation: 'Basic C program',
      };

      const result = codeExampleSchema.safeParse(valid);
      expect(result.success).toBe(true);
    });

    it('should validate code example without explanation', () => {
      const valid = {
        language: 'Python',
        code: 'print("Hello")',
      };

      const result = codeExampleSchema.safeParse(valid);
      expect(result.success).toBe(true);
    });
  });

  describe('conceptContentSchema', () => {
    it('should validate complete concept content', () => {
      const valid = {
        title: 'Process Scheduling',
        definition: 'The method by which processes are given CPU time',
        simpleExplanation: 'How the OS decides which program runs next',
        technicalExplanation: 'Detailed technical explanation...',
        prerequisites: ['Process Concept', 'CPU'],
        keyPoints: ['Key point 1', 'Key point 2'],
        examples: ['Example 1'],
        applications: ['Application 1'],
        advantages: ['Advantage 1'],
        disadvantages: ['Disadvantage 1'],
        limitations: ['Limitation 1'],
        commonMistakes: ['Mistake 1'],
        algorithm: 'Step 1: ...',
        pseudocode: 'WHILE true DO...',
        codeExamples: [
          {
            language: 'C',
            code: 'schedule();',
          },
        ],
        examAnswer: 'Exam-ready answer...',
        relatedTopics: ['CPU Scheduling', 'Context Switching'],
        // AI-generated references (no UUIDs required)
        references: [
          {
            filename: 'textbook.pdf',
            page: 42,
          },
        ],
      };

      const result = conceptContentSchema.safeParse(valid);
      expect(result.success).toBe(true);
    });

    it('should validate minimal concept content (title only)', () => {
      const valid = {
        title: 'Process',
      };

      const result = conceptContentSchema.safeParse(valid);
      expect(result.success).toBe(true);
    });

    it('should reject empty title', () => {
      const invalid = {
        title: '',
      };

      const result = conceptContentSchema.safeParse(invalid);
      expect(result.success).toBe(false);
    });

    it('should reject title exceeding max length', () => {
      const invalid = {
        title: 'a'.repeat(301),
      };

      const result = conceptContentSchema.safeParse(invalid);
      expect(result.success).toBe(false);
    });

    it('should validate content with only some optional fields', () => {
      const valid = {
        title: 'Semaphore',
        definition: 'A synchronization primitive',
        simpleExplanation: 'A traffic light for threads',
        examAnswer: 'Detailed exam answer',
      };

      const result = conceptContentSchema.safeParse(valid);
      expect(result.success).toBe(true);
    });

    it('should validate content with legacy string examples (backward compatibility)', () => {
      const valid = {
        title: 'Process Scheduling',
        definition: 'Method of allocating CPU time',
        examples: ['Round Robin scheduling', 'First Come First Served', 'Shortest Job First'],
      };

      const result = conceptContentSchema.safeParse(valid);
      expect(result.success).toBe(true);
    });

    it('should validate content with new structured examples', () => {
      const valid = {
        title: 'Process Scheduling',
        definition: 'Method of allocating CPU time',
        examples: [
          {
            title: 'Round Robin',
            description: 'Each process gets equal CPU time slice',
            explanation: 'Prevents starvation and ensures fairness',
          },
          {
            title: 'FCFS',
            description: 'Processes executed in arrival order',
          },
        ],
      };

      const result = conceptContentSchema.safeParse(valid);
      expect(result.success).toBe(true);
    });

    it('should reject mixed string and structured examples', () => {
      const invalid = {
        title: 'Test',
        examples: [
          'String example',
          { title: 'Structured', description: 'Object example' },
        ],
      };

      const result = conceptContentSchema.safeParse(invalid);
      expect(result.success).toBe(false);
    });
  });

  describe('generateContentRequestSchema', () => {
    it('should validate with defaults', () => {
      const valid = {};

      const result = generateContentRequestSchema.safeParse(valid);
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.includeExamples).toBe(true);
        expect(result.data.includeCode).toBe(false);
      }
    });

    it('should validate with explicit values', () => {
      const valid = {
        includeExamples: false,
        includeCode: true,
      };

      const result = generateContentRequestSchema.safeParse(valid);
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.includeExamples).toBe(false);
        expect(result.data.includeCode).toBe(true);
      }
    });
  });

  describe('regenerateContentSectionSchema', () => {
    it('should validate valid section names', () => {
      const validSections = [
        'definition',
        'simpleExplanation',
        'technicalExplanation',
        'examples',
        'algorithm',
        'examAnswer',
      ];

      validSections.forEach((section) => {
        const result = regenerateContentSectionSchema.safeParse({ section });
        expect(result.success).toBe(true);
      });
    });

    it('should reject invalid section name', () => {
      const invalid = {
        section: 'invalidSection',
      };

      const result = regenerateContentSectionSchema.safeParse(invalid);
      expect(result.success).toBe(false);
    });
  });
});
