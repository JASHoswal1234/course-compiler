import { describe, it, expect, vi, beforeEach } from 'vitest';
import { SyllabusService } from '@/lib/services/syllabus.service';
import { createClient } from '@/lib/supabase/server';
import type { ExtractedSyllabus } from '@/lib/schemas/syllabus';

// Mock dependencies
vi.mock('@/lib/supabase/server');
vi.mock('@/lib/ai');

describe('SyllabusService - Draft vs Save', () => {
  const mockCourseId = 'test-course-id';
  
  const mockExtractedSyllabus: ExtractedSyllabus = {
    documentType: 'academic_syllabus',
    courseTitle: 'Operating Systems',
    courseDescription: 'Introduction to OS concepts',
    units: [
      {
        title: 'Introduction',
        description: 'Course overview',
        topics: [
          { title: 'What is an OS?' },
          { title: 'History of Operating Systems' },
        ],
      },
      {
        title: 'Processes',
        topics: [
          { title: 'Process Concept' },
          { title: 'Process Scheduling' },
        ],
      },
    ],
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('parseSyllabus', () => {
    it('should return extracted structure without saving to database', async () => {
      const mockSupabase = {
        from: vi.fn().mockReturnValue({
          select: vi.fn().mockReturnValue({
            eq: vi.fn().mockReturnValue({
              eq: vi.fn().mockResolvedValue({
                data: [
                  {
                    id: 'doc-1',
                    filename: 'syllabus.pdf',
                    extracted_text: 'Unit 1: Introduction\n- What is an OS?\n- History',
                  },
                ],
                error: null,
              }),
            }),
          }),
        }),
      };

      vi.mocked(createClient).mockResolvedValue(mockSupabase as any);

      const mockAIProvider = {
        generateStructured: vi.fn().mockResolvedValue({
          data: mockExtractedSyllabus,
          usage: { inputTokens: 100, outputTokens: 50 },
        }),
      };

      const { createAIProvider } = await import('@/lib/ai');
      vi.mocked(createAIProvider).mockReturnValue(mockAIProvider as any);

      const result = await SyllabusService.parseSyllabus(mockCourseId);

      expect(result).toEqual(mockExtractedSyllabus);
      
      // Verify no database writes occurred during parsing
      expect(mockSupabase.from).toHaveBeenCalledWith('documents');
      expect(mockSupabase.from).not.toHaveBeenCalledWith('units');
      expect(mockSupabase.from).not.toHaveBeenCalledWith('topics');
    });
  });

  describe('saveSyllabusStructure', () => {
    it('should save structure atomically via RPC', async () => {
      const mockRpcResult = {
        units: [
          { id: 'unit-1', title: 'Introduction', order_index: 0 },
          { id: 'unit-2', title: 'Processes', order_index: 1 },
        ],
        topics: [
          { id: 'topic-1', unit_id: 'unit-1', title: 'What is an OS?', order_index: 0 },
          { id: 'topic-2', unit_id: 'unit-1', title: 'History of Operating Systems', order_index: 1 },
          { id: 'topic-3', unit_id: 'unit-2', title: 'Process Concept', order_index: 0 },
          { id: 'topic-4', unit_id: 'unit-2', title: 'Process Scheduling', order_index: 1 },
        ],
      };

      const mockSupabase = {
        rpc: vi.fn().mockResolvedValue({
          data: mockRpcResult,
          error: null,
        }),
        from: vi.fn().mockReturnValue({
          update: vi.fn().mockReturnValue({
            eq: vi.fn().mockResolvedValue({
              data: null,
              error: null,
            }),
          }),
        }),
      };

      vi.mocked(createClient).mockResolvedValue(mockSupabase as any);

      const result = await SyllabusService.saveSyllabusStructure(
        mockCourseId,
        mockExtractedSyllabus
      );

      expect(result.units).toHaveLength(2);
      expect(result.topics).toHaveLength(4);
      
      // Verify RPC was called with document_type
      expect(mockSupabase.rpc).toHaveBeenCalledWith('save_course_structure', {
        p_course_id: mockCourseId,
        p_document_type: 'academic_syllabus',
        p_units: expect.any(Array),
      });
    });

    it('should throw error if RPC fails (atomicity preserved)', async () => {
      const mockSupabase = {
        rpc: vi.fn().mockResolvedValue({
          data: null,
          error: { message: 'Database constraint violation' },
        }),
        from: vi.fn(),
      };

      vi.mocked(createClient).mockResolvedValue(mockSupabase as any);

      await expect(
        SyllabusService.saveSyllabusStructure(mockCourseId, mockExtractedSyllabus)
      ).rejects.toThrow('Failed to save course structure');

      // Verify course update was not attempted (transaction failed)
      expect(mockSupabase.from).not.toHaveBeenCalled();
    });
  });

  describe('getCourseStructure', () => {
    it('should return empty array when no structure exists', async () => {
      const mockSupabase = {
        from: vi.fn((table: string) => {
          if (table === 'courses') {
            return {
              select: vi.fn().mockReturnValue({
                eq: vi.fn().mockReturnValue({
                  single: vi.fn().mockResolvedValue({
                    data: { document_type: null },
                    error: null,
                  }),
                }),
              }),
            };
          }
          // For units table
          return {
            select: vi.fn().mockReturnValue({
              eq: vi.fn().mockReturnValue({
                order: vi.fn().mockResolvedValue({
                  data: [],
                  error: null,
                }),
              }),
            }),
          };
        }),
      };

      vi.mocked(createClient).mockResolvedValue(mockSupabase as any);

      const result = await SyllabusService.getCourseStructure(mockCourseId);

      expect(result.units).toEqual([]);
      expect(result.documentType).toBeNull();
    });

    it('should return structured units with topics and document_type', async () => {
      const mockUnits = [
        { id: 'unit-1', course_id: mockCourseId, title: 'Unit 1', order_index: 0 },
        { id: 'unit-2', course_id: mockCourseId, title: 'Unit 2', order_index: 1 },
      ];

      const mockTopics = [
        { id: 'topic-1', unit_id: 'unit-1', title: 'Topic 1.1', order_index: 0 },
        { id: 'topic-2', unit_id: 'unit-1', title: 'Topic 1.2', order_index: 1 },
        { id: 'topic-3', unit_id: 'unit-2', title: 'Topic 2.1', order_index: 0 },
      ];

      const mockSupabase = {
        from: vi.fn((table: string) => {
          if (table === 'courses') {
            return {
              select: vi.fn().mockReturnValue({
                eq: vi.fn().mockReturnValue({
                  single: vi.fn().mockResolvedValue({
                    data: { document_type: 'academic_syllabus' },
                    error: null,
                  }),
                }),
              }),
            };
          }
          if (table === 'units') {
            return {
              select: vi.fn().mockReturnValue({
                eq: vi.fn().mockReturnValue({
                  order: vi.fn().mockResolvedValue({
                    data: mockUnits,
                    error: null,
                  }),
                }),
              }),
            };
          }
          // For topics table
          return {
            select: vi.fn().mockReturnValue({
              eq: vi.fn().mockReturnValue({
                order: vi.fn().mockResolvedValue({
                  data: mockTopics,
                  error: null,
                }),
              }),
            }),
          };
        }),
      };

      vi.mocked(createClient).mockResolvedValue(mockSupabase as any);

      const result = await SyllabusService.getCourseStructure(mockCourseId);

      expect(result.units).toHaveLength(2);
      expect(result.units[0].topics).toHaveLength(2);
      expect(result.units[1].topics).toHaveLength(1);
      expect(result.documentType).toBe('academic_syllabus');
    });
  });
});
