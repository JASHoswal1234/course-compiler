import { describe, it, expect } from 'vitest';
import {
  extractedTopicSchema,
  extractedUnitSchema,
  extractedSyllabusSchema,
  createUnitSchema,
  updateUnitSchema,
  createTopicSchema,
  updateTopicSchema,
} from '@/lib/schemas/syllabus';

describe('Syllabus Schema Validation', () => {
  describe('extractedTopicSchema', () => {
    it('should validate valid topic', () => {
      const topic = {
        title: 'Process Synchronization',
        description: 'Learn about semaphores and monitors',
      };

      const result = extractedTopicSchema.safeParse(topic);
      expect(result.success).toBe(true);
    });

    it('should validate topic without description', () => {
      const topic = { title: 'Process Synchronization' };
      const result = extractedTopicSchema.safeParse(topic);
      expect(result.success).toBe(true);
    });

    it('should reject topic without title', () => {
      const topic = { description: 'Some description' };
      const result = extractedTopicSchema.safeParse(topic);
      expect(result.success).toBe(false);
    });

    it('should reject topic with empty title', () => {
      const topic = { title: '' };
      const result = extractedTopicSchema.safeParse(topic);
      expect(result.success).toBe(false);
    });

    it('should reject topic with title exceeding 200 chars', () => {
      const topic = { title: 'a'.repeat(201) };
      const result = extractedTopicSchema.safeParse(topic);
      expect(result.success).toBe(false);
    });
  });

  describe('extractedUnitSchema', () => {
    it('should validate valid unit with topics', () => {
      const unit = {
        title: 'Process Management',
        description: 'Introduction to processes',
        topics: [
          { title: 'Process States' },
          { title: 'Process Control Block' },
        ],
      };

      const result = extractedUnitSchema.safeParse(unit);
      expect(result.success).toBe(true);
    });

    it('should validate unit without description', () => {
      const unit = {
        title: 'Process Management',
        topics: [{ title: 'Process States' }],
      };

      const result = extractedUnitSchema.safeParse(unit);
      expect(result.success).toBe(true);
    });

    it('should reject unit without topics', () => {
      const unit = {
        title: 'Process Management',
        topics: [],
      };

      const result = extractedUnitSchema.safeParse(unit);
      expect(result.success).toBe(false);
    });

    it('should reject unit with invalid topic', () => {
      const unit = {
        title: 'Process Management',
        topics: [{ description: 'Missing title' }],
      };

      const result = extractedUnitSchema.safeParse(unit);
      expect(result.success).toBe(false);
    });
  });

  describe('extractedSyllabusSchema', () => {
    it('should validate complete syllabus', () => {
      const syllabus = {
        documentType: 'academic_syllabus' as const,
        courseTitle: 'Operating Systems',
        courseDescription: 'Introduction to OS concepts',
        units: [
          {
            title: 'Process Management',
            topics: [{ title: 'Process States' }],
          },
        ],
      };

      const result = extractedSyllabusSchema.safeParse(syllabus);
      expect(result.success).toBe(true);
    });

    it('should validate syllabus without course metadata', () => {
      const syllabus = {
        documentType: 'academic_syllabus' as const,
        units: [
          {
            title: 'Process Management',
            topics: [{ title: 'Process States' }],
          },
        ],
      };

      const result = extractedSyllabusSchema.safeParse(syllabus);
      expect(result.success).toBe(true);
    });

    it('should reject syllabus without units', () => {
      const syllabus = {
        documentType: 'academic_syllabus' as const,
        units: [],
      };
      const result = extractedSyllabusSchema.safeParse(syllabus);
      expect(result.success).toBe(false);
    });

    it('should reject syllabus without documentType', () => {
      const syllabus = {
        units: [
          {
            title: 'Process Management',
            topics: [{ title: 'Process States' }],
          },
        ],
      };
      const result = extractedSyllabusSchema.safeParse(syllabus);
      expect(result.success).toBe(false);
    });

    it('should validate syllabus with multiple units', () => {
      const syllabus = {
        documentType: 'academic_syllabus' as const,
        units: [
          {
            title: 'Unit 1',
            topics: [{ title: 'Topic 1' }],
          },
          {
            title: 'Unit 2',
            topics: [{ title: 'Topic 2' }, { title: 'Topic 3' }],
          },
        ],
      };

      const result = extractedSyllabusSchema.safeParse(syllabus);
      expect(result.success).toBe(true);
    });

    it('should validate assignment brief document type', () => {
      const syllabus = {
        documentType: 'assignment_brief' as const,
        courseTitle: 'Software Project',
        units: [
          {
            title: 'What to Build',
            topics: [{ title: 'Core Features' }],
          },
        ],
      };

      const result = extractedSyllabusSchema.safeParse(syllabus);
      expect(result.success).toBe(true);
    });

    it('should validate all document types', () => {
      const types = ['academic_syllabus', 'assignment_brief', 'exam_paper', 'course_material', 'unknown'] as const;
      
      types.forEach(type => {
        const syllabus = {
          documentType: type,
          units: [
            {
              title: 'Test Unit',
              topics: [{ title: 'Test Topic' }],
            },
          ],
        };

        const result = extractedSyllabusSchema.safeParse(syllabus);
        expect(result.success).toBe(true);
      });
    });
  });

  describe('createUnitSchema', () => {
    it('should validate valid unit creation', () => {
      const unit = {
        title: 'Process Management',
        description: 'Introduction to processes',
        order_index: 0,
      };

      const result = createUnitSchema.safeParse(unit);
      expect(result.success).toBe(true);
    });

    it('should validate unit without description', () => {
      const unit = { title: 'Process Management', order_index: 0 };
      const result = createUnitSchema.safeParse(unit);
      expect(result.success).toBe(true);
    });

    it('should reject negative order_index', () => {
      const unit = { title: 'Process Management', order_index: -1 };
      const result = createUnitSchema.safeParse(unit);
      expect(result.success).toBe(false);
    });
  });

  describe('updateUnitSchema', () => {
    it('should validate partial unit update', () => {
      const update = { title: 'Updated Title' };
      const result = updateUnitSchema.safeParse(update);
      expect(result.success).toBe(true);
    });

    it('should validate empty update object', () => {
      const update = {};
      const result = updateUnitSchema.safeParse(update);
      expect(result.success).toBe(true);
    });

    it('should validate description set to null', () => {
      const update = { description: null };
      const result = updateUnitSchema.safeParse(update);
      expect(result.success).toBe(true);
    });
  });

  describe('createTopicSchema', () => {
    it('should validate valid topic creation', () => {
      const topic = {
        title: 'Process States',
        description: 'New, Ready, Running, etc.',
        order_index: 0,
      };

      const result = createTopicSchema.safeParse(topic);
      expect(result.success).toBe(true);
    });

    it('should validate topic without description', () => {
      const topic = { title: 'Process States', order_index: 0 };
      const result = createTopicSchema.safeParse(topic);
      expect(result.success).toBe(true);
    });
  });

  describe('updateTopicSchema', () => {
    it('should validate partial topic update', () => {
      const update = { title: 'Updated Topic Title' };
      const result = updateTopicSchema.safeParse(update);
      expect(result.success).toBe(true);
    });

    it('should validate reordering', () => {
      const update = { order_index: 5 };
      const result = updateTopicSchema.safeParse(update);
      expect(result.success).toBe(true);
    });
  });
});
