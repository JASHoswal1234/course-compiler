import { describe, it, expect, vi, beforeEach } from 'vitest';
import { RetrievalService } from '@/lib/services/retrieval.service';

// Mock dependencies
vi.mock('@/lib/supabase/server', () => ({
  createClient: vi.fn(),
}));

vi.mock('@/lib/ai', () => ({
  createAIProvider: vi.fn(),
}));

describe('RetrievalService', () => {
  let mockSupabase: any;
  let mockAIProvider: any;
  let createClient: any;
  let createAIProvider: any;

  beforeEach(async () => {
    vi.clearAllMocks();

    // Import mocked modules
    const supabaseModule = await import('@/lib/supabase/server');
    const aiModule = await import('@/lib/ai');

    createClient = supabaseModule.createClient as any;
    createAIProvider = aiModule.createAIProvider as any;

    // Mock Supabase client
    mockSupabase = {
      from: vi.fn().mockReturnThis(),
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      single: vi.fn(),
      rpc: vi.fn(),
      textSearch: vi.fn().mockReturnThis(),
      limit: vi.fn().mockReturnThis(),
    };

    createClient.mockResolvedValue(mockSupabase);

    // Mock AI provider
    mockAIProvider = {
      embed: vi.fn(),
    };

    createAIProvider.mockReturnValue(mockAIProvider);
  });

  describe('retrieveForTopic', () => {
    const mockTopic = {
      id: 'topic-1',
      title: 'CPU Scheduling',
      description: 'Algorithms for process scheduling',
      unit: {
        title: 'Process Management',
        course: {
          id: 'course-1',
          title: 'Operating Systems',
        },
      },
    };

    it('should retrieve chunks using vector similarity', async () => {
      // Mock topic retrieval
      mockSupabase.single.mockResolvedValueOnce({
        data: mockTopic,
        error: null,
      });

      // Mock embedding generation with correct 768 dimensions
      const correct768Dimensions = new Array(768).fill(0.1);
      mockAIProvider.embed.mockResolvedValue({
        embeddings: [correct768Dimensions],
        model: 'text-embedding-004',
        dimension: 768,
      });

      // Mock vector search RPC
      mockSupabase.rpc.mockResolvedValue({
        data: [
          {
            content: 'CPU scheduling algorithms include FCFS, SJF, and Round Robin.',
            document_id: 'doc-1',
            filename: 'os-textbook.pdf',
            chunk_id: 'chunk-1',
            metadata: { page: 42 },
            similarity: 0.15, // distance
          },
        ],
        error: null,
      });

      const result = await RetrievalService.retrieveForTopic('topic-1');

      expect(result.chunks).toHaveLength(1);
      expect(result.chunks[0].content).toContain('CPU scheduling');
      expect(result.chunks[0].source.page).toBe(42);
      expect(result.chunks[0].similarity).toBeCloseTo(0.85, 2); // 1 - 0.15
      expect(result.courseContext.topicTitle).toBe('CPU Scheduling');
    });

    it('should fall back to text search when embedding generation fails', async () => {
      // Mock topic retrieval
      mockSupabase.single.mockResolvedValueOnce({
        data: mockTopic,
        error: null,
      });

      // Mock embedding generation failure
      mockAIProvider.embed.mockRejectedValue(new Error('Rate limit'));

      // Mock text search fallback
      mockSupabase.limit.mockResolvedValue({
        data: [
          {
            id: 'chunk-1',
            content: 'Text search result about CPU scheduling',
            metadata: { page: 10 },
            document: {
              id: 'doc-1',
              filename: 'lecture-notes.pdf',
              course_id: 'course-1',
            },
          },
        ],
        error: null,
      });

      const result = await RetrievalService.retrieveForTopic('topic-1');

      expect(result.chunks).toHaveLength(1);
      expect(result.chunks[0].content).toContain('Text search result');
      expect(result.chunks[0].similarity).toBe(0.5); // Placeholder for text search
    });

    it('should fall back to text search when vector search fails', async () => {
      // Mock topic retrieval
      mockSupabase.single.mockResolvedValueOnce({
        data: mockTopic,
        error: null,
      });

      // Mock embedding generation success with correct 768 dimensions
      const correct768Dimensions = new Array(768).fill(0.1);
      mockAIProvider.embed.mockResolvedValue({
        embeddings: [correct768Dimensions],
        model: 'text-embedding-004',
        dimension: 768,
      });

      // Mock vector search failure
      mockSupabase.rpc.mockResolvedValue({
        data: null,
        error: { message: 'RPC function not found' },
      });

      // Mock text search fallback
      mockSupabase.limit.mockResolvedValue({
        data: [
          {
            id: 'chunk-1',
            content: 'Fallback text search result',
            metadata: {},
            document: {
              id: 'doc-1',
              filename: 'notes.pdf',
              course_id: 'course-1',
            },
          },
        ],
        error: null,
      });

      const result = await RetrievalService.retrieveForTopic('topic-1');

      expect(result.chunks).toHaveLength(1);
      expect(result.chunks[0].content).toContain('Fallback');
    });

    it('should return empty chunks when no embeddings and text search returns nothing', async () => {
      // Mock topic retrieval
      mockSupabase.single.mockResolvedValueOnce({
        data: mockTopic,
        error: null,
      });

      // Mock embedding generation returns empty
      mockAIProvider.embed.mockResolvedValue({
        embeddings: [],
        model: 'text-embedding-004',
        dimension: 768,
      });

      // Mock text search returns empty
      mockSupabase.limit.mockResolvedValue({
        data: [],
        error: null,
      });

      const result = await RetrievalService.retrieveForTopic('topic-1');

      expect(result.chunks).toHaveLength(0);
      expect(result.courseContext).toBeDefined();
      expect(result.courseContext.topicTitle).toBe('CPU Scheduling');
    });

    it('should respect topK and similarity threshold options', async () => {
      // Mock topic retrieval
      mockSupabase.single.mockResolvedValueOnce({
        data: mockTopic,
        error: null,
      });

      // Mock embedding generation with correct 768 dimensions
      const correct768Dimensions = new Array(768).fill(0.1);
      mockAIProvider.embed.mockResolvedValue({
        embeddings: [correct768Dimensions],
        model: 'text-embedding-004',
        dimension: 768,
      });

      // Mock vector search
      mockSupabase.rpc.mockResolvedValue({
        data: [],
        error: null,
      });

      await RetrievalService.retrieveForTopic('topic-1', {
        topK: 10,
        similarityThreshold: 0.8,
      });

      expect(mockSupabase.rpc).toHaveBeenCalledWith('match_document_chunks', {
        query_embedding: correct768Dimensions,
        p_course_id: 'course-1',
        match_threshold: expect.closeTo(0.2, 5), // Allow floating point tolerance
        match_count: 10,
      });
    });
  });

  describe('retrieveByTextSearch', () => {
    it('should retrieve chunks using text search', async () => {
      mockSupabase.limit.mockResolvedValue({
        data: [
          {
            id: 'chunk-1',
            content: 'Process scheduling in operating systems',
            metadata: { page: 5 },
            document: {
              id: 'doc-1',
              filename: 'chapter1.pdf',
              course_id: 'course-1',
            },
          },
          {
            id: 'chunk-2',
            content: 'Scheduling algorithms comparison',
            metadata: { page: 12, section: '2.3' },
            document: {
              id: 'doc-1',
              filename: 'chapter1.pdf',
              course_id: 'course-1',
            },
          },
        ],
        error: null,
      });

      const result = await RetrievalService.retrieveByTextSearch(
        'course-1',
        'scheduling algorithms',
        5
      );

      expect(result).toHaveLength(2);
      expect(result[0].content).toContain('Process scheduling');
      expect(result[0].source.page).toBe(5);
      expect(result[1].source.section).toBe('2.3');
    });

    it('should return empty array when text search fails', async () => {
      mockSupabase.limit.mockResolvedValue({
        data: null,
        error: { message: 'Search error' },
      });

      const result = await RetrievalService.retrieveByTextSearch('course-1', 'test', 5);

      expect(result).toEqual([]);
    });

    it('should handle chunks without metadata gracefully', async () => {
      mockSupabase.limit.mockResolvedValue({
        data: [
          {
            id: 'chunk-1',
            content: 'Content without metadata',
            metadata: {},
            document: {
              id: 'doc-1',
              filename: 'file.pdf',
              course_id: 'course-1',
            },
          },
        ],
        error: null,
      });

      const result = await RetrievalService.retrieveByTextSearch('course-1', 'test', 5);

      expect(result).toHaveLength(1);
      expect(result[0].source.page).toBeUndefined();
      expect(result[0].source.section).toBeUndefined();
    });
  });
});
