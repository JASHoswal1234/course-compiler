import { describe, it, expect, vi, beforeEach } from 'vitest';
import { SyllabusService } from '@/lib/services/syllabus.service';
import type { ExtractedSyllabus } from '@/lib/schemas/syllabus';

// Mock dependencies
vi.mock('@/lib/supabase/server', () => ({
  createClient: vi.fn(),
}));

describe('SyllabusService - Document Type Persistence', () => {
  let mockSupabase: any;
  let createClient: any;

  beforeEach(async () => {
    vi.clearAllMocks();

    const supabaseModule = await import('@/lib/supabase/server');
    createClient = supabaseModule.createClient as any;

    // Mock Supabase client
    mockSupabase = {
      rpc: vi.fn(),
      from: vi.fn().mockReturnThis(),
      select: vi.fn().mockReturnThis(),
      update: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      single: vi.fn().mockReturnThis(),
      order: vi.fn().mockReturnThis(),
    };

    createClient.mockResolvedValue(mockSupabase);
  });

  describe('saveSyllabusStructure', () => {
    it('should persist academic_syllabus document type', async () => {
      const courseId = 'test-course-123';
      const syllabus: ExtractedSyllabus = {
        documentType: 'academic_syllabus',
        courseTitle: 'Operating Systems',
        units: [
          {
            title: 'Unit 1: Introduction',
            topics: [{ title: 'Topic 1.1' }],
          },
        ],
      };

      mockSupabase.rpc.mockResolvedValue({
        data: { units: [], topics: [] },
        error: null,
      });

      mockSupabase.eq.mockResolvedValue({ error: null });

      await SyllabusService.saveSyllabusStructure(courseId, syllabus);

      // Verify RPC was called with document_type
      expect(mockSupabase.rpc).toHaveBeenCalledWith('save_course_structure', {
        p_course_id: courseId,
        p_units: expect.any(Array),
        p_document_type: 'academic_syllabus',
      });
    });

    it('should persist assignment_brief document type', async () => {
      const courseId = 'test-assignment-456';
      const syllabus: ExtractedSyllabus = {
        documentType: 'assignment_brief',
        courseTitle: 'HH Goa Shortlisting Task',
        units: [
          {
            title: 'What to Build',
            topics: [{ title: 'Core Features' }],
          },
          {
            title: 'Requirements',
            topics: [{ title: 'Technical Stack' }],
          },
        ],
      };

      mockSupabase.rpc.mockResolvedValue({
        data: { units: [], topics: [] },
        error: null,
      });

      mockSupabase.eq.mockResolvedValue({ error: null });

      await SyllabusService.saveSyllabusStructure(courseId, syllabus);

      // Verify RPC was called with document_type
      expect(mockSupabase.rpc).toHaveBeenCalledWith('save_course_structure', {
        p_course_id: courseId,
        p_units: expect.any(Array),
        p_document_type: 'assignment_brief',
      });
    });

    it('should persist exam_paper document type', async () => {
      const courseId = 'test-exam-789';
      const syllabus: ExtractedSyllabus = {
        documentType: 'exam_paper',
        courseTitle: 'Midterm Exam',
        units: [
          {
            title: 'Part A: Multiple Choice',
            topics: [{ title: 'Question 1' }],
          },
        ],
      };

      mockSupabase.rpc.mockResolvedValue({
        data: { units: [], topics: [] },
        error: null,
      });

      mockSupabase.eq.mockResolvedValue({ error: null });

      await SyllabusService.saveSyllabusStructure(courseId, syllabus);

      expect(mockSupabase.rpc).toHaveBeenCalledWith('save_course_structure', {
        p_course_id: courseId,
        p_units: expect.any(Array),
        p_document_type: 'exam_paper',
      });
    });

    it('should persist course_material document type', async () => {
      const courseId = 'test-material-101';
      const syllabus: ExtractedSyllabus = {
        documentType: 'course_material',
        courseTitle: 'Lecture Notes',
        units: [
          {
            title: 'Chapter 1',
            topics: [{ title: 'Section 1.1' }],
          },
        ],
      };

      mockSupabase.rpc.mockResolvedValue({
        data: { units: [], topics: [] },
        error: null,
      });

      mockSupabase.eq.mockResolvedValue({ error: null });

      await SyllabusService.saveSyllabusStructure(courseId, syllabus);

      expect(mockSupabase.rpc).toHaveBeenCalledWith('save_course_structure', {
        p_course_id: courseId,
        p_units: expect.any(Array),
        p_document_type: 'course_material',
      });
    });

    it('should persist unknown document type', async () => {
      const courseId = 'test-unknown-202';
      const syllabus: ExtractedSyllabus = {
        documentType: 'unknown',
        units: [
          {
            title: 'Section 1',
            topics: [{ title: 'Item 1' }],
          },
        ],
      };

      mockSupabase.rpc.mockResolvedValue({
        data: { units: [], topics: [] },
        error: null,
      });

      mockSupabase.eq.mockResolvedValue({ error: null });

      await SyllabusService.saveSyllabusStructure(courseId, syllabus);

      expect(mockSupabase.rpc).toHaveBeenCalledWith('save_course_structure', {
        p_course_id: courseId,
        p_units: expect.any(Array),
        p_document_type: 'unknown',
      });
    });
  });

  describe('getCourseStructure', () => {
    it('should retrieve document_type with course structure', async () => {
      const courseId = 'test-course-456';

      // Mock course document_type fetch
      mockSupabase.single.mockResolvedValueOnce({
        data: { document_type: 'assignment_brief' },
        error: null,
      });

      // Mock units fetch
      mockSupabase.order.mockResolvedValueOnce({
        data: [
          {
            id: 'unit-1',
            course_id: courseId,
            title: 'What to Build',
            description: null,
            order_index: 0,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          },
        ],
        error: null,
      });

      // Mock topics fetch
      mockSupabase.order.mockResolvedValueOnce({
        data: [
          {
            id: 'topic-1',
            unit_id: 'unit-1',
            course_id: courseId,
            title: 'Core Features',
            description: null,
            order_index: 0,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          },
        ],
        error: null,
      });

      const result = await SyllabusService.getCourseStructure(courseId);

      expect(result.documentType).toBe('assignment_brief');
      expect(result.units).toHaveLength(1);
      expect(result.units[0].topics).toHaveLength(1);
    });

    it('should return null document_type for courses without one', async () => {
      const courseId = 'test-course-old';

      // Mock course with no document_type (backward compatibility)
      mockSupabase.single.mockResolvedValueOnce({
        data: { document_type: null },
        error: null,
      });

      mockSupabase.order.mockResolvedValueOnce({
        data: [],
        error: null,
      });

      const result = await SyllabusService.getCourseStructure(courseId);

      expect(result.documentType).toBeNull();
      expect(result.units).toHaveLength(0);
    });

    it('should handle course fetch error gracefully', async () => {
      const courseId = 'test-course-error';

      // Mock course fetch error
      mockSupabase.single.mockResolvedValueOnce({
        data: null,
        error: { message: 'Course not found' },
      });

      // Still proceed with units fetch
      mockSupabase.order.mockResolvedValueOnce({
        data: [],
        error: null,
      });

      const result = await SyllabusService.getCourseStructure(courseId);

      // Should not throw, document_type should be undefined
      expect(result.documentType).toBeUndefined();
      expect(result.units).toHaveLength(0);
    });
  });

  describe('Backward Compatibility', () => {
    it('should work with existing courses that have no document_type', async () => {
      const courseId = 'legacy-course-123';

      // Existing course with academic syllabus structure but no document_type
      mockSupabase.single.mockResolvedValueOnce({
        data: { document_type: null },
        error: null,
      });

      mockSupabase.order.mockResolvedValueOnce({
        data: [
          {
            id: 'unit-1',
            course_id: courseId,
            title: 'Unit 1: Introduction',
            description: 'OS fundamentals',
            order_index: 0,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          },
        ],
        error: null,
      });

      mockSupabase.order.mockResolvedValueOnce({
        data: [
          {
            id: 'topic-1',
            unit_id: 'unit-1',
            course_id: courseId,
            title: 'Topic 1.1: Computer System Overview',
            description: null,
            order_index: 0,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          },
        ],
        error: null,
      });

      const result = await SyllabusService.getCourseStructure(courseId);

      // Should still return structure with null documentType
      expect(result.documentType).toBeNull();
      expect(result.units).toHaveLength(1);
      expect(result.units[0].topics).toHaveLength(1);
      expect(result.units[0].title).toBe('Unit 1: Introduction');
    });
  });
});
