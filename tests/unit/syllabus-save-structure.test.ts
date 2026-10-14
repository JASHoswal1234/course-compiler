import { describe, it, expect, vi, beforeEach } from 'vitest';
import { SyllabusService } from '@/lib/services/syllabus.service';
import type { ExtractedSyllabus } from '@/lib/schemas/syllabus';

// Mock dependencies
vi.mock('@/lib/supabase/server', () => ({
  createClient: vi.fn(),
}));

describe('SyllabusService - Save Structure with 4 Units and 17 Topics', () => {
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
      update: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
    };

    createClient.mockResolvedValue(mockSupabase);
  });

  it('should save structure with 4 units and 17 topics atomically', async () => {
    const courseId = 'test-course-123';

    // Mock extracted syllabus with 4 units and 17 topics (4+5+4+4 = 17)
    const extractedSyllabus: ExtractedSyllabus = {
      documentType: 'academic_syllabus',
      courseTitle: 'Operating Systems',
      courseDescription: 'Introduction to Operating Systems concepts',
      units: [
        {
          title: 'Unit 1: Introduction',
          description: 'OS fundamentals',
          topics: [
            { title: 'Topic 1.1: Computer System Overview', description: 'Basic concepts' },
            { title: 'Topic 1.2: OS Structure', description: 'Layered approach' },
            { title: 'Topic 1.3: System Calls', description: 'Interface mechanisms' },
            { title: 'Topic 1.4: OS Services', description: 'Core services' },
          ],
        },
        {
          title: 'Unit 2: Process Management',
          description: 'Process scheduling and synchronization',
          topics: [
            { title: 'Topic 2.1: Process Concept', description: 'Process definition' },
            { title: 'Topic 2.2: Process Scheduling', description: 'CPU scheduling' },
            { title: 'Topic 2.3: Inter-Process Communication', description: 'IPC mechanisms' },
            { title: 'Topic 2.4: Threads', description: 'Multithreading' },
            { title: 'Topic 2.5: Synchronization', description: 'Critical sections' },
          ],
        },
        {
          title: 'Unit 3: Memory Management',
          description: 'Memory allocation strategies',
          topics: [
            { title: 'Topic 3.1: Memory Basics', description: 'Address spaces' },
            { title: 'Topic 3.2: Paging', description: 'Page tables' },
            { title: 'Topic 3.3: Virtual Memory', description: 'Demand paging' },
            { title: 'Topic 3.4: Page Replacement', description: 'Algorithms' },
          ],
        },
        {
          title: 'Unit 4: File Systems',
          description: 'File system implementation',
          topics: [
            { title: 'Topic 4.1: File Concept', description: 'File types' },
            { title: 'Topic 4.2: Directory Structure', description: 'Tree structure' },
            { title: 'Topic 4.3: File Allocation', description: 'Allocation methods' },
            { title: 'Topic 4.4: Disk Management', description: 'Disk scheduling' },
          ],
        },
      ],
    };

    // Mock RPC response with 4 units and 17 topics
    const mockUnits = extractedSyllabus.units.map((unit, unitIdx) => ({
      id: `unit-${unitIdx + 1}`,
      course_id: courseId,
      title: unit.title,
      description: unit.description,
      order_index: unitIdx,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    }));

    const mockTopics = extractedSyllabus.units.flatMap((unit, unitIdx) =>
      unit.topics.map((topic, topicIdx) => ({
        id: `topic-${unitIdx + 1}-${topicIdx + 1}`,
        unit_id: `unit-${unitIdx + 1}`,
        course_id: courseId,
        title: topic.title,
        description: topic.description,
        order_index: topicIdx,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      }))
    );

    mockSupabase.rpc.mockResolvedValue({
      data: {
        units: mockUnits,
        topics: mockTopics,
      },
      error: null,
    });

    // Mock course update
    mockSupabase.eq.mockResolvedValue({ error: null });

    // Call saveSyllabusStructure
    const result = await SyllabusService.saveSyllabusStructure(courseId, extractedSyllabus);

    // Verify RPC was called with correct data including document_type
    expect(mockSupabase.rpc).toHaveBeenCalledWith('save_course_structure', {
      p_course_id: courseId,
      p_document_type: 'academic_syllabus',
      p_units: expect.arrayContaining([
        expect.objectContaining({
          title: 'Unit 1: Introduction',
          description: 'OS fundamentals',
          orderIndex: 0,
          topics: expect.arrayContaining([
            expect.objectContaining({ title: 'Topic 1.1: Computer System Overview', orderIndex: 0 }),
            expect.objectContaining({ title: 'Topic 1.2: OS Structure', orderIndex: 1 }),
            expect.objectContaining({ title: 'Topic 1.3: System Calls', orderIndex: 2 }),
            expect.objectContaining({ title: 'Topic 1.4: OS Services', orderIndex: 3 }),
          ]),
        }),
        expect.objectContaining({
          title: 'Unit 2: Process Management',
          topics: expect.arrayContaining([
            expect.objectContaining({ title: 'Topic 2.1: Process Concept' }),
            expect.objectContaining({ title: 'Topic 2.2: Process Scheduling' }),
            expect.objectContaining({ title: 'Topic 2.3: Inter-Process Communication' }),
            expect.objectContaining({ title: 'Topic 2.4: Threads' }),
            expect.objectContaining({ title: 'Topic 2.5: Synchronization' }),
          ]),
        }),
        expect.objectContaining({
          title: 'Unit 3: Memory Management',
          topics: expect.arrayContaining([
            expect.objectContaining({ title: 'Topic 3.1: Memory Basics' }),
            expect.objectContaining({ title: 'Topic 3.2: Paging' }),
            expect.objectContaining({ title: 'Topic 3.3: Virtual Memory' }),
            expect.objectContaining({ title: 'Topic 3.4: Page Replacement' }),
          ]),
        }),
        expect.objectContaining({
          title: 'Unit 4: File Systems',
          topics: expect.arrayContaining([
            expect.objectContaining({ title: 'Topic 4.1: File Concept' }),
            expect.objectContaining({ title: 'Topic 4.2: Directory Structure' }),
            expect.objectContaining({ title: 'Topic 4.3: File Allocation' }),
            expect.objectContaining({ title: 'Topic 4.4: Disk Management' }),
          ]),
        }),
      ]),
    });

    // Verify course metadata was updated
    expect(mockSupabase.from).toHaveBeenCalledWith('courses');
    expect(mockSupabase.update).toHaveBeenCalledWith({
      title: 'Operating Systems',
      description: 'Introduction to Operating Systems concepts',
    });

    // Verify result structure
    expect(result.units).toHaveLength(4);
    expect(result.topics).toHaveLength(17);

    // Verify units are in correct order
    expect(result.units[0].title).toBe('Unit 1: Introduction');
    expect(result.units[1].title).toBe('Unit 2: Process Management');
    expect(result.units[2].title).toBe('Unit 3: Memory Management');
    expect(result.units[3].title).toBe('Unit 4: File Systems');

    // Verify topic count per unit
    const unit1Topics = result.topics.filter((t) => t.unit_id === 'unit-1');
    const unit2Topics = result.topics.filter((t) => t.unit_id === 'unit-2');
    const unit3Topics = result.topics.filter((t) => t.unit_id === 'unit-3');
    const unit4Topics = result.topics.filter((t) => t.unit_id === 'unit-4');

    expect(unit1Topics).toHaveLength(4);
    expect(unit2Topics).toHaveLength(5);
    expect(unit3Topics).toHaveLength(4);
    expect(unit4Topics).toHaveLength(4);
  });

  it('should handle RPC error with detailed error information', async () => {
    const courseId = 'test-course-456';
    const syllabus: ExtractedSyllabus = {
      documentType: 'academic_syllabus',
      units: [
        {
          title: 'Test Unit',
          topics: [{ title: 'Test Topic' }],
        },
      ],
    };

    // Mock RPC error
    mockSupabase.rpc.mockResolvedValue({
      data: null,
      error: {
        code: '23505',
        message: 'duplicate key value violates unique constraint',
        details: 'Key (course_id, order_index)=(test-course-456, 0) already exists.',
        hint: 'Delete existing units first',
      },
    });

    // Should throw with error message
    await expect(SyllabusService.saveSyllabusStructure(courseId, syllabus)).rejects.toThrow(
      /Failed to save course structure/
    );

    // Verify RPC was called with document_type
    expect(mockSupabase.rpc).toHaveBeenCalledWith('save_course_structure', {
      p_course_id: courseId,
      p_document_type: 'academic_syllabus',
      p_units: expect.any(Array),
    });
  });

  it('should preserve atomic behavior - all or nothing', async () => {
    const courseId = 'test-course-789';
    const syllabus: ExtractedSyllabus = {
      documentType: 'academic_syllabus',
      units: [
        {
          title: 'Unit 1',
          topics: [{ title: 'Topic 1.1' }, { title: 'Topic 1.2' }],
        },
        {
          title: 'Unit 2',
          topics: [{ title: 'Topic 2.1' }],
        },
      ],
    };

    // Mock RPC failure (simulating failure during second unit insert)
    mockSupabase.rpc.mockResolvedValue({
      data: null,
      error: {
        code: 'P0001',
        message: 'Transaction rolled back',
      },
    });

    // Should throw and NOT partially insert data
    await expect(SyllabusService.saveSyllabusStructure(courseId, syllabus)).rejects.toThrow();

    // Verify single RPC call (atomic operation)
    expect(mockSupabase.rpc).toHaveBeenCalledTimes(1);
  });
});
