import { describe, it, expect, beforeEach, vi } from 'vitest';
import { POST } from '@/app/api/topics/[topicId]/diagrams/generate/route';
import { createClient } from '@/lib/supabase/server';
import { ContentService } from '@/lib/services/content.service';
import { DiagramGenerationService } from '@/lib/services/diagram-generation.service';
import { RetrievalService } from '@/lib/services/retrieval.service';
import { NextRequest } from 'next/server';
import type { ConceptContent } from '@/lib/schemas/content';
import type { DiagramDSL } from '@/lib/schemas/diagram';

// Mock dependencies
vi.mock('@/lib/supabase/server');
vi.mock('@/lib/services/content.service');
vi.mock('@/lib/services/diagram-generation.service');
vi.mock('@/lib/services/retrieval.service');

const mockCreateClient = createClient as ReturnType<typeof vi.fn>;
const mockContentService = ContentService as any;
const mockDiagramService = DiagramGenerationService as any;
const mockRetrievalService = RetrievalService as any;

describe('POST /api/topics/[topicId]/diagrams/generate', () => {
  const mockTopicId = 'topic-123';
  const mockUserId = 'user-456';
  const mockCourseId = 'course-789';

  const mockExistingContent: ConceptContent = {
    title: 'Process Scheduling',
    definition: 'Process scheduling is...',
    simpleExplanation: 'The OS decides...',
    technicalExplanation: 'Schedulers use algorithms...',
    keyPoints: ['CPU utilization', 'Waiting time'],
  };

  const mockGeneratedDiagrams: DiagramDSL[] = [
    {
      version: '1.0',
      type: 'flowchart',
      title: 'FCFS Scheduling',
      nodes: [
        { id: 'start', label: 'Start', kind: 'start' },
        { id: 'end', label: 'End', kind: 'end' },
      ],
      connections: [{ id: 'c1', from: 'start', to: 'end' }],
    },
  ];

  const mockContext = {
    courseContext: {
      courseTitle: 'Operating Systems',
      courseDescription: 'OS concepts',
      unitTitle: 'Process Management',
      unitDescription: 'Processes',
      topicTitle: 'Process Scheduling',
      topicDescription: 'CPU scheduling',
    },
    chunks: [],
  };

  let mockSupabase: any;

  beforeEach(() => {
    vi.clearAllMocks();

    // Mock Supabase client
    mockSupabase = {
      auth: {
        getUser: vi.fn(),
      },
      from: vi.fn(() => mockSupabase),
      select: vi.fn(() => mockSupabase),
      eq: vi.fn(() => mockSupabase),
      single: vi.fn(),
      update: vi.fn(() => mockSupabase),
    };

    mockCreateClient.mockResolvedValue(mockSupabase);
  });

  const createRequest = (body: any = {}) => {
    return {
      json: vi.fn().mockResolvedValue(body),
    } as unknown as NextRequest;
  };

  const createParams = () => Promise.resolve({ topicId: mockTopicId });

  it('should generate diagrams successfully', async () => {
    // Mock authentication
    mockSupabase.auth.getUser.mockResolvedValue({
      data: { user: { id: mockUserId } },
      error: null,
    });

    // Mock topic verification
    mockSupabase.single.mockResolvedValueOnce({
      data: {
        id: mockTopicId,
        title: 'Process Scheduling',
        course: { user_id: mockUserId },
      },
      error: null,
    });

    // Mock existing content
    mockContentService.getContent.mockResolvedValue({
      id: 'content-1',
      topic_id: mockTopicId,
      content_data: mockExistingContent,
      prompt_version: '1.0',
      model_version: 'gemini-3.8-flash',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    });

    // Mock retrieval context
    mockRetrievalService.retrieveForTopic.mockResolvedValue(mockContext);

    // Mock diagram generation
    mockDiagramService.generateDiagrams.mockResolvedValue({
      diagrams: mockGeneratedDiagrams,
      generatedAt: new Date().toISOString(),
    });

    // Mock database update
    mockSupabase.single.mockResolvedValueOnce({
      data: {
        id: 'content-1',
        content_data: {
          ...mockExistingContent,
          diagrams: mockGeneratedDiagrams,
        },
      },
      error: null,
    });

    const request = createRequest({ maxDiagrams: 2 });
    const response = await POST(request, { params: createParams() });
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data.status).toBe('success');
    expect(data.diagrams).toEqual(mockGeneratedDiagrams);
    expect(data.diagramCount).toBe(1);
  });

  it('should return 401 if not authenticated', async () => {
    mockSupabase.auth.getUser.mockResolvedValue({
      data: { user: null },
      error: new Error('Not authenticated'),
    });

    const request = createRequest();
    const response = await POST(request, { params: createParams() });
    const data = await response.json();

    expect(response.status).toBe(401);
    expect(data.error.code).toBe('UNAUTHORIZED');
  });

  it('should return 404 if topic not found', async () => {
    mockSupabase.auth.getUser.mockResolvedValue({
      data: { user: { id: mockUserId } },
      error: null,
    });

    mockSupabase.single.mockResolvedValueOnce({
      data: null,
      error: new Error('Not found'),
    });

    const request = createRequest();
    const response = await POST(request, { params: createParams() });
    const data = await response.json();

    expect(response.status).toBe(404);
    expect(data.error.code).toBe('NOT_FOUND');
  });

  it('should return 403 if user does not own the course', async () => {
    mockSupabase.auth.getUser.mockResolvedValue({
      data: { user: { id: mockUserId } },
      error: null,
    });

    mockSupabase.single.mockResolvedValueOnce({
      data: {
        id: mockTopicId,
        title: 'Process Scheduling',
        course: { user_id: 'other-user' }, // Different user
      },
      error: null,
    });

    const request = createRequest();
    const response = await POST(request, { params: createParams() });
    const data = await response.json();

    expect(response.status).toBe(403);
    expect(data.error.code).toBe('FORBIDDEN');
  });

  it('should return 400 for invalid request parameters', async () => {
    mockSupabase.auth.getUser.mockResolvedValue({
      data: { user: { id: mockUserId } },
      error: null,
    });

    mockSupabase.single.mockResolvedValueOnce({
      data: {
        id: mockTopicId,
        title: 'Process Scheduling',
        course: { user_id: mockUserId },
      },
      error: null,
    });

    const request = createRequest({ maxDiagrams: 10 }); // Exceeds max of 3
    const response = await POST(request, { params: createParams() });
    const data = await response.json();

    expect(response.status).toBe(400);
    expect(data.error.code).toBe('VALIDATION_ERROR');
  });

  it('should return 404 if content does not exist', async () => {
    mockSupabase.auth.getUser.mockResolvedValue({
      data: { user: { id: mockUserId } },
      error: null,
    });

    mockSupabase.single.mockResolvedValueOnce({
      data: {
        id: mockTopicId,
        title: 'Process Scheduling',
        course: { user_id: mockUserId },
      },
      error: null,
    });

    mockContentService.getContent.mockResolvedValue(null);

    const request = createRequest();
    const response = await POST(request, { params: createParams() });
    const data = await response.json();

    expect(response.status).toBe(404);
    expect(data.error.code).toBe('CONTENT_NOT_FOUND');
    expect(data.error.message).toContain('content must be generated before');
  });

  it('should return 409 if diagrams already exist and regenerate=false', async () => {
    mockSupabase.auth.getUser.mockResolvedValue({
      data: { user: { id: mockUserId } },
      error: null,
    });

    mockSupabase.single.mockResolvedValueOnce({
      data: {
        id: mockTopicId,
        title: 'Process Scheduling',
        course: { user_id: mockUserId },
      },
      error: null,
    });

    mockContentService.getContent.mockResolvedValue({
      id: 'content-1',
      topic_id: mockTopicId,
      content_data: {
        ...mockExistingContent,
        diagrams: mockGeneratedDiagrams, // Already has diagrams
      },
      prompt_version: '1.0',
      model_version: 'gemini-3.8-flash',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    });

    const request = createRequest({ regenerate: false });
    const response = await POST(request, { params: createParams() });
    const data = await response.json();

    expect(response.status).toBe(409);
    expect(data.error.code).toBe('DIAGRAMS_EXIST');
  });

  it('should regenerate diagrams when regenerate=true', async () => {
    mockSupabase.auth.getUser.mockResolvedValue({
      data: { user: { id: mockUserId } },
      error: null,
    });

    mockSupabase.single.mockResolvedValueOnce({
      data: {
        id: mockTopicId,
        title: 'Process Scheduling',
        course: { user_id: mockUserId },
      },
      error: null,
    });

    // Content already has diagrams
    mockContentService.getContent.mockResolvedValue({
      id: 'content-1',
      topic_id: mockTopicId,
      content_data: {
        ...mockExistingContent,
        diagrams: [mockGeneratedDiagrams[0]], // Old diagrams
      },
      prompt_version: '1.0',
      model_version: 'gemini-3.8-flash',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    });

    mockRetrievalService.retrieveForTopic.mockResolvedValue(mockContext);

    // New diagrams
    const newDiagrams: DiagramDSL[] = [
      {
        version: '1.0',
        type: 'state-machine',
        title: 'Process States',
        nodes: [
          { id: 'initial', label: 'New', kind: 'initial' },
          { id: 'ready', label: 'Ready', kind: 'state' },
        ],
        connections: [{ id: 't1', from: 'initial', to: 'ready', label: 'admit' }],
      },
    ];

    mockDiagramService.generateDiagrams.mockResolvedValue({
      diagrams: newDiagrams,
      generatedAt: new Date().toISOString(),
    });

    mockSupabase.single.mockResolvedValueOnce({
      data: {
        id: 'content-1',
        content_data: {
          ...mockExistingContent,
          diagrams: newDiagrams,
        },
      },
      error: null,
    });

    const request = createRequest({ regenerate: true });
    const response = await POST(request, { params: createParams() });
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data.diagrams).toEqual(newDiagrams);
    expect(mockDiagramService.generateDiagrams).toHaveBeenCalled();
  });

  it('should return 429 for rate limit errors', async () => {
    mockSupabase.auth.getUser.mockResolvedValue({
      data: { user: { id: mockUserId } },
      error: null,
    });

    mockSupabase.single.mockResolvedValueOnce({
      data: {
        id: mockTopicId,
        title: 'Process Scheduling',
        course: { user_id: mockUserId },
      },
      error: null,
    });

    mockContentService.getContent.mockResolvedValue({
      id: 'content-1',
      topic_id: mockTopicId,
      content_data: mockExistingContent,
      prompt_version: '1.0',
      model_version: 'gemini-3.8-flash',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    });

    mockRetrievalService.retrieveForTopic.mockResolvedValue(mockContext);

    mockDiagramService.generateDiagrams.mockRejectedValue(
      new Error('AI service rate limit exceeded')
    );

    const request = createRequest();
    const response = await POST(request, { params: createParams() });
    const data = await response.json();

    expect(response.status).toBe(429);
    expect(data.error.code).toBe('RATE_LIMIT');
  });

  it('should return 500 for configuration errors', async () => {
    mockSupabase.auth.getUser.mockResolvedValue({
      data: { user: { id: mockUserId } },
      error: null,
    });

    mockSupabase.single.mockResolvedValueOnce({
      data: {
        id: mockTopicId,
        title: 'Process Scheduling',
        course: { user_id: mockUserId },
      },
      error: null,
    });

    mockContentService.getContent.mockResolvedValue({
      id: 'content-1',
      topic_id: mockTopicId,
      content_data: mockExistingContent,
      prompt_version: '1.0',
      model_version: 'gemini-3.8-flash',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    });

    mockRetrievalService.retrieveForTopic.mockResolvedValue(mockContext);

    mockDiagramService.generateDiagrams.mockRejectedValue(
      new Error('GEMINI_API_KEY not configured')
    );

    const request = createRequest();
    const response = await POST(request, { params: createParams() });
    const data = await response.json();

    expect(response.status).toBe(500);
    expect(data.error.code).toBe('CONFIGURATION_ERROR');
  });

  it('should preserve all existing content fields when adding diagrams', async () => {
    mockSupabase.auth.getUser.mockResolvedValue({
      data: { user: { id: mockUserId } },
      error: null,
    });

    mockSupabase.single.mockResolvedValueOnce({
      data: {
        id: mockTopicId,
        title: 'Process Scheduling',
        course: { user_id: mockUserId },
      },
      error: null,
    });

    const richContent: ConceptContent = {
      ...mockExistingContent,
      examples: ['Example 1', 'Example 2'],
      applications: ['App 1', 'App 2'],
      advantages: ['Pro 1'],
      disadvantages: ['Con 1'],
    };

    mockContentService.getContent.mockResolvedValue({
      id: 'content-1',
      topic_id: mockTopicId,
      content_data: richContent,
      prompt_version: '1.0',
      model_version: 'gemini-3.8-flash',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    });

    mockRetrievalService.retrieveForTopic.mockResolvedValue(mockContext);

    mockDiagramService.generateDiagrams.mockResolvedValue({
      diagrams: mockGeneratedDiagrams,
      generatedAt: new Date().toISOString(),
    });

    let updatedContent: any;
    mockSupabase.update.mockImplementation((data: any) => {
      updatedContent = data.content_data;
      return mockSupabase;
    });

    mockSupabase.single.mockResolvedValueOnce({
      data: { id: 'content-1', content_data: updatedContent },
      error: null,
    });

    const request = createRequest();
    await POST(request, { params: createParams() });

    // Verify all fields preserved
    expect(updatedContent.definition).toBe(richContent.definition);
    expect(updatedContent.simpleExplanation).toBe(richContent.simpleExplanation);
    expect(updatedContent.technicalExplanation).toBe(richContent.technicalExplanation);
    expect(updatedContent.examples).toEqual(richContent.examples);
    expect(updatedContent.applications).toEqual(richContent.applications);
    expect(updatedContent.advantages).toEqual(richContent.advantages);
    expect(updatedContent.disadvantages).toEqual(richContent.disadvantages);
    expect(updatedContent.diagrams).toEqual(mockGeneratedDiagrams);
  });
});
