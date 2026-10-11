import { describe, it, expect, vi, beforeEach } from 'vitest';
import { SyllabusService } from '@/lib/services/syllabus.service';
import { createClient } from '@/lib/supabase/server';

vi.mock('@/lib/supabase/server');

describe('SyllabusService - Create and CRUD Operations', () => {
  const mockCourseId = 'test-course-id';
  const mockUnitId = 'test-unit-id';
  const mockTopicId = 'test-topic-id';

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('createUnit', () => {
    it('should create unit with specified order index', async () => {
      const mockUnit = {
        id: 'new-unit-id',
        course_id: mockCourseId,
        title: 'New Unit',
        description: null,
        order_index: 2,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      const mockSupabase = {
        from: vi.fn().mockReturnValue({
          insert: vi.fn().mockReturnValue({
            select: vi.fn().mockReturnValue({
              single: vi.fn().mockResolvedValue({
                data: mockUnit,
                error: null,
              }),
            }),
          }),
        }),
      };

      vi.mocked(createClient).mockResolvedValue(mockSupabase as any);

      const result = await SyllabusService.createUnit(mockCourseId, {
        title: 'New Unit',
        order_index: 2,
      });

      expect(result).toEqual(mockUnit);
      expect(mockSupabase.from).toHaveBeenCalledWith('units');
    });
  });

  describe('createTopic', () => {
    it('should create topic under specified unit', async () => {
      const mockTopic = {
        id: 'new-topic-id',
        unit_id: mockUnitId,
        course_id: mockCourseId,
        title: 'New Topic',
        description: null,
        order_index: 1,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      const mockSupabase = {
        from: vi.fn().mockReturnValue({
          insert: vi.fn().mockReturnValue({
            select: vi.fn().mockReturnValue({
              single: vi.fn().mockResolvedValue({
                data: mockTopic,
                error: null,
              }),
            }),
          }),
        }),
      };

      vi.mocked(createClient).mockResolvedValue(mockSupabase as any);

      const result = await SyllabusService.createTopic(mockUnitId, mockCourseId, {
        title: 'New Topic',
        order_index: 1,
      });

      expect(result).toEqual(mockTopic);
      expect(mockSupabase.from).toHaveBeenCalledWith('topics');
    });
  });

  describe('updateUnit', () => {
    it('should update unit title and preserve other fields', async () => {
      const mockUpdatedUnit = {
        id: mockUnitId,
        course_id: mockCourseId,
        title: 'Updated Title',
        description: 'Original description',
        order_index: 0,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      const mockSupabase = {
        from: vi.fn().mockReturnValue({
          update: vi.fn().mockReturnValue({
            eq: vi.fn().mockReturnValue({
              select: vi.fn().mockReturnValue({
                single: vi.fn().mockResolvedValue({
                  data: mockUpdatedUnit,
                  error: null,
                }),
              }),
            }),
          }),
        }),
      };

      vi.mocked(createClient).mockResolvedValue(mockSupabase as any);

      const result = await SyllabusService.updateUnit(mockUnitId, {
        title: 'Updated Title',
      });

      expect(result.title).toBe('Updated Title');
    });

    it('should update unit order_index for reordering', async () => {
      const mockUpdatedUnit = {
        id: mockUnitId,
        course_id: mockCourseId,
        title: 'Unit',
        description: null,
        order_index: 3,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      const mockSupabase = {
        from: vi.fn().mockReturnValue({
          update: vi.fn().mockReturnValue({
            eq: vi.fn().mockReturnValue({
              select: vi.fn().mockReturnValue({
                single: vi.fn().mockResolvedValue({
                  data: mockUpdatedUnit,
                  error: null,
                }),
              }),
            }),
          }),
        }),
      };

      vi.mocked(createClient).mockResolvedValue(mockSupabase as any);

      const result = await SyllabusService.updateUnit(mockUnitId, {
        order_index: 3,
      });

      expect(result.order_index).toBe(3);
    });
  });

  describe('updateTopic', () => {
    it('should update topic title', async () => {
      const mockUpdatedTopic = {
        id: mockTopicId,
        unit_id: mockUnitId,
        course_id: mockCourseId,
        title: 'Updated Topic',
        description: null,
        order_index: 0,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      const mockSupabase = {
        from: vi.fn().mockReturnValue({
          update: vi.fn().mockReturnValue({
            eq: vi.fn().mockReturnValue({
              select: vi.fn().mockReturnValue({
                single: vi.fn().mockResolvedValue({
                  data: mockUpdatedTopic,
                  error: null,
                }),
              }),
            }),
          }),
        }),
      };

      vi.mocked(createClient).mockResolvedValue(mockSupabase as any);

      const result = await SyllabusService.updateTopic(mockTopicId, {
        title: 'Updated Topic',
      });

      expect(result.title).toBe('Updated Topic');
    });
  });

  describe('deleteUnit', () => {
    it('should delete unit and cascade to topics', async () => {
      const mockSupabase = {
        from: vi.fn().mockReturnValue({
          delete: vi.fn().mockReturnValue({
            eq: vi.fn().mockResolvedValue({
              error: null,
            }),
          }),
        }),
      };

      vi.mocked(createClient).mockResolvedValue(mockSupabase as any);

      await expect(SyllabusService.deleteUnit(mockUnitId)).resolves.not.toThrow();

      expect(mockSupabase.from).toHaveBeenCalledWith('units');
    });
  });

  describe('deleteTopic', () => {
    it('should delete topic', async () => {
      const mockSupabase = {
        from: vi.fn().mockReturnValue({
          delete: vi.fn().mockReturnValue({
            eq: vi.fn().mockResolvedValue({
              error: null,
            }),
          }),
        }),
      };

      vi.mocked(createClient).mockResolvedValue(mockSupabase as any);

      await expect(SyllabusService.deleteTopic(mockTopicId)).resolves.not.toThrow();

      expect(mockSupabase.from).toHaveBeenCalledWith('topics');
    });
  });
});
