import { describe, it, expect } from 'vitest';
import {
  conceptContentSchema,
  aiGeneratedReferenceSchema,
  sourceReferenceSchema,
} from '@/lib/schemas/content';

describe('Content Schema Validation', () => {
  describe('aiGeneratedReferenceSchema', () => {
    it('should accept references without UUIDs', () => {
      const valid = {
        filename: 'document.pdf',
        page: 42,
        section: 'Introduction',
      };

      const result = aiGeneratedReferenceSchema.safeParse(valid);
      expect(result.success).toBe(true);
    });

    it('should accept references with only filename', () => {
      const valid = {
        filename: 'lecture-notes.pdf',
      };

      const result = aiGeneratedReferenceSchema.safeParse(valid);
      expect(result.success).toBe(true);
    });

    it('should reject invalid page numbers', () => {
      const invalid = {
        filename: 'document.pdf',
        page: -1, // negative page
      };

      const result = aiGeneratedReferenceSchema.safeParse(invalid);
      expect(result.success).toBe(false);
    });

    it('should reject non-integer page numbers', () => {
      const invalid = {
        filename: 'document.pdf',
        page: 3.14, // decimal page
      };

      const result = aiGeneratedReferenceSchema.safeParse(invalid);
      expect(result.success).toBe(false);
    });
  });

  describe('sourceReferenceSchema', () => {
    it('should require valid UUID for documentId', () => {
      const invalid = {
        documentId: 'not-a-uuid',
        filename: 'document.pdf',
      };

      const result = sourceReferenceSchema.safeParse(invalid);
      expect(result.success).toBe(false);
    });

    it('should accept valid source reference with UUIDs', () => {
      const valid = {
        documentId: '123e4567-e89b-12d3-a456-426614174000',
        filename: 'document.pdf',
        chunkId: '223e4567-e89b-12d3-a456-426614174001',
        page: 5,
        section: 'Chapter 1',
      };

      const result = sourceReferenceSchema.safeParse(valid);
      expect(result.success).toBe(true);
    });
  });

  describe('conceptContentSchema', () => {
    it('should accept content with AI-generated references (no UUIDs)', () => {
      const valid = {
        title: 'Test Topic',
        definition: 'A test definition',
        references: [
          {
            filename: 'source.pdf',
            page: 10,
          },
        ],
      };

      const result = conceptContentSchema.safeParse(valid);
      expect(result.success).toBe(true);
    });

    it('should accept content without references', () => {
      const valid = {
        title: 'Test Topic',
        definition: 'A test definition',
        simpleExplanation: 'Simple explanation',
      };

      const result = conceptContentSchema.safeParse(valid);
      expect(result.success).toBe(true);
    });

    it('should accept content with empty optional arrays', () => {
      const valid = {
        title: 'Test Topic',
        definition: 'A test definition',
        prerequisites: [],
        keyPoints: [],
        examples: [],
      };

      const result = conceptContentSchema.safeParse(valid);
      expect(result.success).toBe(true);
    });

    it('should accept content with undefined optional fields', () => {
      const valid = {
        title: 'Test Topic',
        definition: 'A test definition',
        prerequisites: undefined,
        keyPoints: undefined,
      };

      const result = conceptContentSchema.safeParse(valid);
      expect(result.success).toBe(true);
    });

    it('should reject content with title exceeding max length', () => {
      const invalid = {
        title: 'A'.repeat(301), // 301 characters
        definition: 'A test definition',
      };

      const result = conceptContentSchema.safeParse(invalid);
      expect(result.success).toBe(false);
      if (!result.success) {
        const titleError = result.error.issues.find((i) => i.path[0] === 'title');
        expect(titleError).toBeDefined();
        expect(titleError?.message).toContain('300');
      }
    });

    it('should reject content with empty title', () => {
      const invalid = {
        title: '',
        definition: 'A test definition',
      };

      const result = conceptContentSchema.safeParse(invalid);
      expect(result.success).toBe(false);
      if (!result.success) {
        const titleError = result.error.issues.find((i) => i.path[0] === 'title');
        expect(titleError).toBeDefined();
      }
    });

    it('should reject content with empty definition string', () => {
      const invalid = {
        title: 'Test Topic',
        definition: '', // empty but present
      };

      const result = conceptContentSchema.safeParse(invalid);
      expect(result.success).toBe(false);
      if (!result.success) {
        const defError = result.error.issues.find((i) => i.path[0] === 'definition');
        expect(defError).toBeDefined();
      }
    });

    it('should accept content with all fields populated', () => {
      const valid = {
        title: 'Operating System Process',
        definition: 'A process is a program in execution',
        simpleExplanation: 'When you open an app, it becomes a process',
        technicalExplanation: 'A process consists of code, data, heap, and stack',
        prerequisites: ['Basic programming', 'Computer architecture'],
        keyPoints: ['Has unique PID', 'Has own memory space', 'Scheduled by OS'],
        examples: ['Chrome browser', 'Word processor'],
        applications: ['Multitasking', 'Resource isolation'],
        advantages: ['Memory protection', 'Isolation'],
        disadvantages: ['Context switching overhead'],
        limitations: ['Limited by CPU cores'],
        commonMistakes: ['Confusing process with thread', 'Not closing file handles'],
        algorithm: 'Process creation: fork() → exec()',
        pseudocode: 'if fork() == 0: exec(program)',
        codeExamples: [
          {
            language: 'C',
            code: 'pid_t pid = fork();',
            explanation: 'Creates child process',
          },
        ],
        examAnswer: 'A process is an instance of a program in execution...',
        relatedTopics: ['Threads', 'Scheduling', 'Memory Management'],
        references: [
          {
            filename: 'os-textbook.pdf',
            page: 45,
            section: 'Chapter 3',
          },
        ],
      };

      const result = conceptContentSchema.safeParse(valid);
      expect(result.success).toBe(true);
    });

    it('should provide detailed error paths for nested validation failures', () => {
      const invalid = {
        title: 'Test Topic',
        codeExamples: [
          {
            // missing required 'language' field
            code: 'console.log("hello")',
          },
        ],
      };

      const result = conceptContentSchema.safeParse(invalid);
      expect(result.success).toBe(false);
      if (!result.success) {
        const codeError = result.error.issues.find(
          (i) => i.path[0] === 'codeExamples' && i.path[1] === 0 && i.path[2] === 'language'
        );
        expect(codeError).toBeDefined();
      }
    });

    it('should provide detailed error paths for invalid reference data', () => {
      const invalid = {
        title: 'Test Topic',
        references: [
          {
            filename: 'source.pdf',
            page: 'five', // should be number
          },
        ],
      };

      const result = conceptContentSchema.safeParse(invalid);
      expect(result.success).toBe(false);
      if (!result.success) {
        const refError = result.error.issues.find(
          (i) => i.path[0] === 'references' && i.path[1] === 0 && i.path[2] === 'page'
        );
        expect(refError).toBeDefined();
        expect(refError?.message).toContain('number');
      }
    });
  });

  describe('Schema evolution and backward compatibility', () => {
    it('should accept legacy content without new optional fields', () => {
      const legacy = {
        title: 'Legacy Topic',
        definition: 'Old definition',
        // Missing newer fields like limitations, pseudocode
      };

      const result = conceptContentSchema.safeParse(legacy);
      expect(result.success).toBe(true);
    });

    it('should accept content with extra unknown fields (passthrough)', () => {
      const withExtra = {
        title: 'Test Topic',
        definition: 'A definition',
        unknownField: 'should be ignored',
      };

      // By default, Zod strips unknown fields
      const result = conceptContentSchema.safeParse(withExtra);
      expect(result.success).toBe(true);
      if (result.success) {
        expect('unknownField' in result.data).toBe(false);
      }
    });

    it('should accept legacy string examples', () => {
      const legacy = {
        title: 'Legacy Topic',
        examples: ['String example 1', 'String example 2'],
      };

      const result = conceptContentSchema.safeParse(legacy);
      expect(result.success).toBe(true);
    });

    it('should accept new structured examples', () => {
      const modern = {
        title: 'Modern Topic',
        examples: [
          { title: 'Example 1', description: 'Description 1' },
          { title: 'Example 2', description: 'Description 2', explanation: 'Extra context' },
        ],
      };

      const result = conceptContentSchema.safeParse(modern);
      expect(result.success).toBe(true);
    });

    it('should reject mixed string and structured examples', () => {
      const mixed = {
        title: 'Mixed Topic',
        examples: [
          'String example',
          { title: 'Structured', description: 'Object example' },
        ],
      };

      const result = conceptContentSchema.safeParse(mixed);
      expect(result.success).toBe(false);
    });
  });
});
