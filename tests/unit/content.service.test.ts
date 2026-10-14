import { describe, it, expect, vi, beforeEach } from 'vitest';
import { ContentService } from '@/lib/services/content.service';
import { RetrievalService } from '@/lib/services/retrieval.service';
import { createClient } from '@/lib/supabase/server';
import { createAIProvider } from '@/lib/ai';

// Mock dependencies
vi.mock('@/lib/supabase/server');
vi.mock('@/lib/ai');
vi.mock('@/lib/services/retrieval.service');

describe('ContentService', () => {
  const mockTopicId = 'topic-123';
  const mockCourseId = 'course-123';
  const mockContentId = 'content-123';

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('generateContent', () => {
    it('should generate content with retrieval context', async () => {
      const mockContext = {
        chunks: [
          {
            content: 'Process scheduling manages CPU allocation',
            source: {
              documentId: 'doc-1',
              filename: 'textbook.pdf',
              chunkId: 'chunk-1',
              page: 42,
            },
            similarity: 0.85,
          },
        ],
        courseContext: {
          courseTitle: 'Operating Systems',
          unitTitle: 'Process Management',
          topicTitle: 'CPU Scheduling',
          topicDescription: 'How CPU allocates time to processes',
        },
      };

      vi.mocked(RetrievalService.retrieveForTopic).mockResolvedValue(mockContext);

      const mockGeneratedData = {
        title: 'CPU Scheduling',
        definition: 'Method of allocating CPU time',
        simpleExplanation: 'How the OS decides which process runs',
        technicalExplanation: 'Detailed explanation...',
      };

      const mockAIProvider = {
        generateStructured: vi.fn().mockResolvedValue({
          data: mockGeneratedData,
          usage: {
            promptTokens: 100,
            completionTokens: 200,
            totalTokens: 300,
          },
          model: 'gemini-2.5-flash',
        }),
      };

      vi.mocked(createAIProvider).mockReturnValue(mockAIProvider as any);

      const mockSupabase = {
        from: vi.fn().mockReturnValue({
          select: vi.fn().mockReturnValue({
            eq: vi.fn().mockReturnValue({
              single: vi.fn().mockResolvedValue({
                data: { course_id: mockCourseId },
                error: null,
              }),
            }),
          }),
          upsert: vi.fn().mockReturnValue({
            select: vi.fn().mockReturnValue({
              single: vi.fn().mockResolvedValue({
                data: {
                  id: mockContentId,
                  topic_id: mockTopicId,
                  course_id: mockCourseId,
                  content_data: mockGeneratedData,
                  created_at: new Date().toISOString(),
                  updated_at: new Date().toISOString(),
                },
                error: null,
              }),
            }),
          }),
        }),
      };

      vi.mocked(createClient).mockResolvedValue(mockSupabase as any);

      const result = await ContentService.generateContent(mockTopicId);

      expect(RetrievalService.retrieveForTopic).toHaveBeenCalledWith(mockTopicId, {
        topK: 5,
        similarityThreshold: 0.7,
      });
      expect(mockAIProvider.generateStructured).toHaveBeenCalled();
      expect(result.id).toBe(mockContentId);
    });

    it('should handle generation with no retrieved chunks', async () => {
      const mockContext = {
        chunks: [],
        courseContext: {
          courseTitle: 'Operating Systems',
          unitTitle: 'Process Management',
          topicTitle: 'CPU Scheduling',
        },
      };

      vi.mocked(RetrievalService.retrieveForTopic).mockResolvedValue(mockContext);

      const mockGeneratedData = {
        title: 'CPU Scheduling',
        definition: 'Method of allocating CPU time',
      };

      const mockAIProvider = {
        generateStructured: vi.fn().mockResolvedValue({
          data: mockGeneratedData,
          model: 'gemini-2.5-flash',
        }),
      };

      vi.mocked(createAIProvider).mockReturnValue(mockAIProvider as any);

      const mockSupabase = {
        from: vi.fn().mockReturnValue({
          select: vi.fn().mockReturnValue({
            eq: vi.fn().mockReturnValue({
              single: vi.fn().mockResolvedValue({
                data: { course_id: mockCourseId },
                error: null,
              }),
            }),
          }),
          upsert: vi.fn().mockReturnValue({
            select: vi.fn().mockReturnValue({
              single: vi.fn().mockResolvedValue({
                data: {
                  id: mockContentId,
                  topic_id: mockTopicId,
                  course_id: mockCourseId,
                  content_data: mockGeneratedData,
                  created_at: new Date().toISOString(),
                  updated_at: new Date().toISOString(),
                },
                error: null,
              }),
            }),
          }),
        }),
      };

      vi.mocked(createClient).mockResolvedValue(mockSupabase as any);

      await ContentService.generateContent(mockTopicId);

      expect(mockAIProvider.generateStructured).toHaveBeenCalled();
      const call = mockAIProvider.generateStructured.mock.calls[0][0];
      expect(call.prompt).toContain('No specific course material found');
    });
  });

  describe('getContent', () => {
    it('should return content if it exists', async () => {
      const mockContent = {
        id: mockContentId,
        topic_id: mockTopicId,
        course_id: mockCourseId,
        content_data: {
          title: 'CPU Scheduling',
          definition: 'Method of allocating CPU time',
        },
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      const mockSupabase = {
        from: vi.fn().mockReturnValue({
          select: vi.fn().mockReturnValue({
            eq: vi.fn().mockReturnValue({
              maybeSingle: vi.fn().mockResolvedValue({
                data: mockContent,
                error: null,
              }),
            }),
          }),
        }),
      };

      vi.mocked(createClient).mockResolvedValue(mockSupabase as any);

      const result = await ContentService.getContent(mockTopicId);

      expect(result).toEqual(mockContent);
    });

    it('should return null if no content exists', async () => {
      const mockSupabase = {
        from: vi.fn().mockReturnValue({
          select: vi.fn().mockReturnValue({
            eq: vi.fn().mockReturnValue({
              maybeSingle: vi.fn().mockResolvedValue({
                data: null,
                error: null,
              }),
            }),
          }),
        }),
      };

      vi.mocked(createClient).mockResolvedValue(mockSupabase as any);

      const result = await ContentService.getContent(mockTopicId);

      expect(result).toBeNull();
    });
  });

  describe('regenerateSection', () => {
    it('should regenerate only the specified section', async () => {
      const existingContent = {
        id: mockContentId,
        topic_id: mockTopicId,
        course_id: mockCourseId,
        content_data: {
          title: 'CPU Scheduling',
          definition: 'Old definition',
          simpleExplanation: 'Old explanation',
        },
      };

      const mockContext = {
        chunks: [],
        courseContext: {
          courseTitle: 'Operating Systems',
          unitTitle: 'Process Management',
          topicTitle: 'CPU Scheduling',
        },
      };

      vi.mocked(RetrievalService.retrieveForTopic).mockResolvedValue(mockContext);

      const mockAIProvider = {
        generateStructured: vi.fn().mockResolvedValue({
          data: {
            definition: 'New improved definition',
          },
          model: 'gemini-2.5-flash',
        }),
      };

      vi.mocked(createAIProvider).mockReturnValue(mockAIProvider as any);

      const mockSupabase = {
        from: vi.fn((table: string) => {
          if (table === 'content') {
            return {
              select: vi.fn().mockReturnValue({
                eq: vi.fn().mockReturnValue({
                  single: vi.fn().mockResolvedValue({
                    data: existingContent,
                    error: null,
                  }),
                }),
              }),
              update: vi.fn().mockReturnValue({
                eq: vi.fn().mockReturnValue({
                  select: vi.fn().mockReturnValue({
                    single: vi.fn().mockResolvedValue({
                      data: {
                        ...existingContent,
                        content_data: {
                          ...existingContent.content_data,
                          definition: 'New improved definition',
                        },
                      },
                      error: null,
                    }),
                  }),
                }),
              }),
            };
          }
          return {};
        }),
      };

      vi.mocked(createClient).mockResolvedValue(mockSupabase as any);

      const result = await ContentService.regenerateSection(mockContentId, 'definition');

      expect(result.content_data.definition).toBe('New improved definition');
      expect(result.content_data.simpleExplanation).toBe('Old explanation');
    });
  });

  describe('deleteContent', () => {
    it('should delete content for a topic', async () => {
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

      await expect(ContentService.deleteContent(mockTopicId)).resolves.not.toThrow();
    });
  });
});
