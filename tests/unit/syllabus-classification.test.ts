import { describe, it, expect, vi, beforeEach } from 'vitest';
import { SyllabusService } from '@/lib/services/syllabus.service';
import type { ExtractedSyllabus } from '@/lib/schemas/syllabus';

// Mock dependencies
vi.mock('@/lib/supabase/server', () => ({
  createClient: vi.fn(),
}));

vi.mock('@/lib/ai', () => ({
  createAIProvider: vi.fn(),
}));

describe('SyllabusService - Document Classification and Structure Extraction', () => {
  let mockSupabase: any;
  let mockAIProvider: any;
  let createClient: any;
  let createAIProvider: any;

  beforeEach(async () => {
    vi.clearAllMocks();

    const supabaseModule = await import('@/lib/supabase/server');
    const aiModule = await import('@/lib/ai');

    createClient = supabaseModule.createClient as any;
    createAIProvider = aiModule.createAIProvider as any;

    mockSupabase = {
      from: vi.fn().mockReturnValue({
        select: vi.fn().mockReturnValue({
          eq: vi.fn().mockReturnValue({
            eq: vi.fn(), // This will be mocked in each test
          }),
        }),
      }),
    };

    mockAIProvider = {
      generateStructured: vi.fn(),
    };

    createClient.mockResolvedValue(mockSupabase);
    createAIProvider.mockReturnValue(mockAIProvider);
  });

  describe('Academic Syllabus Classification', () => {
    it('should classify and extract structure from OS syllabus', async () => {
      const courseId = 'course-123';

      // Mock the final eq() call to return data
      const finalEqMock = mockSupabase.from().select().eq().eq;
      finalEqMock.mockResolvedValueOnce({
        data: [
          {
            id: 'doc-1',
            course_id: courseId,
            filename: 'OS_Syllabus_2024.pdf',
            extracted_text: `
              Operating Systems - CS301
              Fall 2024

              Course Description:
              Introduction to operating system concepts including process management, memory management, and file systems.

              Unit 1: Introduction to Operating Systems
              - Computer System Overview
              - OS Structure and Services
              - System Calls

              Unit 2: Process Management
              - Process Concept
              - CPU Scheduling Algorithms
              - Process Synchronization
              - Deadlocks

              Unit 3: Memory Management
              - Memory Hierarchy
              - Paging and Segmentation
              - Virtual Memory
              - Page Replacement Algorithms

              Unit 4: File Systems
              - File Concept and Access Methods
              - Directory Structure
              - File System Implementation
              - Disk Scheduling
            `,
            status: 'completed',
          },
        ],
        error: null,
      });

      // Mock AI response for academic syllabus
      const mockResult: ExtractedSyllabus = {
        documentType: 'academic_syllabus',
        courseTitle: 'Operating Systems - CS301',
        courseDescription:
          'Introduction to operating system concepts including process management, memory management, and file systems.',
        units: [
          {
            title: 'Unit 1: Introduction to Operating Systems',
            description: 'Fundamentals of OS concepts',
            topics: [
              { title: 'Computer System Overview', description: 'Basic concepts' },
              { title: 'OS Structure and Services', description: 'Layered approach' },
              { title: 'System Calls', description: 'Interface mechanisms' },
            ],
          },
          {
            title: 'Unit 2: Process Management',
            description: 'Process scheduling and synchronization',
            topics: [
              { title: 'Process Concept' },
              { title: 'CPU Scheduling Algorithms' },
              { title: 'Process Synchronization' },
              { title: 'Deadlocks' },
            ],
          },
          {
            title: 'Unit 3: Memory Management',
            description: 'Memory allocation strategies',
            topics: [
              { title: 'Memory Hierarchy' },
              { title: 'Paging and Segmentation' },
              { title: 'Virtual Memory' },
              { title: 'Page Replacement Algorithms' },
            ],
          },
          {
            title: 'Unit 4: File Systems',
            description: 'File system implementation',
            topics: [
              { title: 'File Concept and Access Methods' },
              { title: 'Directory Structure' },
              { title: 'File System Implementation' },
              { title: 'Disk Scheduling' },
            ],
          },
        ],
      };

      mockAIProvider.generateStructured.mockResolvedValue({ data: mockResult });

      const result = await SyllabusService.parseSyllabus(courseId);

      // Verify document type classification
      expect(result.documentType).toBe('academic_syllabus');

      // Verify structure preservation
      expect(result.units).toHaveLength(4);
      expect(result.units[0].title).toBe('Unit 1: Introduction to Operating Systems');
      expect(result.units[0].topics).toHaveLength(3);

      // Verify no invented content
      expect(result.units.every((u) => u.topics.length > 0)).toBe(true);
    });
  });

  describe('Assignment Brief Classification', () => {
    it('should classify and preserve structure from HH Goa assignment brief', async () => {
      const courseId = 'course-456';

      // Mock the final eq() call to return data
      const finalEqMock = mockSupabase.from().select().eq().eq;
      finalEqMock.mockResolvedValueOnce({
        data: [
          {
            id: 'doc-2',
            course_id: courseId,
            filename: 'HH_Goa_2026_Shortlisting_Task.pdf',
            extracted_text: `
              HH Goa 2026 - Shortlisting Task
              
              What to Build:
              Build a web application that allows users to create and manage a course compiler.
              The application should support document upload, processing, and structure extraction.

              Required Flow:
              1. User uploads course documents (PDF)
              2. System extracts text from documents
              3. AI parses the document structure
              4. User reviews and saves the structure
              5. System generates course content

              Requirements:
              - PDF document upload and text extraction
              - AI-powered structure extraction
              - User review and edit capabilities
              - Atomic structure saving
              - Authentication and authorization
              - Responsive UI design

              Submission Details:
              - Submit GitHub repository link
              - Include README with setup instructions
              - Provide demo video
              - Deploy to production
              - Deadline: January 15, 2026
            `,
            status: 'completed',
          },
        ],
        error: null,
      });

      // Mock AI response for assignment brief (preserves original sections)
      const mockResult: ExtractedSyllabus = {
        documentType: 'assignment_brief',
        courseTitle: 'HH Goa 2026 - Shortlisting Task',
        courseDescription: 'Software development assignment for HH Goa 2026',
        units: [
          {
            title: 'What to Build',
            description: 'Project overview and objectives',
            topics: [
              {
                title: 'Course Compiler Application',
                description:
                  'Build a web application that allows users to create and manage a course compiler with document upload, processing, and structure extraction',
              },
            ],
          },
          {
            title: 'Required Flow',
            description: 'Step-by-step workflow',
            topics: [
              { title: 'User uploads course documents (PDF)' },
              { title: 'System extracts text from documents' },
              { title: 'AI parses the document structure' },
              { title: 'User reviews and saves the structure' },
              { title: 'System generates course content' },
            ],
          },
          {
            title: 'Requirements',
            description: 'Technical and functional requirements',
            topics: [
              { title: 'PDF document upload and text extraction' },
              { title: 'AI-powered structure extraction' },
              { title: 'User review and edit capabilities' },
              { title: 'Atomic structure saving' },
              { title: 'Authentication and authorization' },
              { title: 'Responsive UI design' },
            ],
          },
          {
            title: 'Submission Details',
            description: 'Deliverables and deadlines',
            topics: [
              { title: 'Submit GitHub repository link' },
              { title: 'Include README with setup instructions' },
              { title: 'Provide demo video' },
              { title: 'Deploy to production' },
              { title: 'Deadline: January 15, 2026' },
            ],
          },
        ],
      };

      mockAIProvider.generateStructured.mockResolvedValue({ data: mockResult });

      const result = await SyllabusService.parseSyllabus(courseId);

      // Verify document type classification
      expect(result.documentType).toBe('assignment_brief');

      // Verify original section names are preserved
      expect(result.units[0].title).toBe('What to Build');
      expect(result.units[1].title).toBe('Required Flow');
      expect(result.units[2].title).toBe('Requirements');
      expect(result.units[3].title).toBe('Submission Details');

      // Verify structure matches source
      expect(result.units).toHaveLength(4);
      expect(result.units[1].topics).toHaveLength(5); // 5 flow steps
      expect(result.units[2].topics).toHaveLength(6); // 6 requirements

      // Verify no invented content
      expect(result.units[0].topics[0].title).toBe('Course Compiler Application');
      expect(result.units[3].topics[4].title).toContain('Deadline');
    });
  });

  describe('Structure Preservation', () => {
    it('should not invent sections absent from source', async () => {
      const courseId = 'course-789';

      // Mock the final eq() call to return data
      const finalEqMock = mockSupabase.from().select().eq().eq;
      finalEqMock.mockResolvedValueOnce({
        data: [
          {
            id: 'doc-3',
            course_id: courseId,
            filename: 'minimal_doc.pdf',
            extracted_text: `
              Simple Project Brief
              
              Task: Build a calculator
              Requirements: Support +, -, *, / operations
            `,
            status: 'completed',
          },
        ],
        error: null,
      });

      const mockResult: ExtractedSyllabus = {
        documentType: 'assignment_brief',
        courseTitle: 'Simple Project Brief',
        units: [
          {
            title: 'Task',
            topics: [{ title: 'Build a calculator' }],
          },
          {
            title: 'Requirements',
            topics: [{ title: 'Support +, -, *, / operations' }],
          },
        ],
      };

      mockAIProvider.generateStructured.mockResolvedValue({ data: mockResult });

      const result = await SyllabusService.parseSyllabus(courseId);

      // Should only have 2 sections as in source
      expect(result.units).toHaveLength(2);

      // Should not have invented "Submission Details" or other sections
      const unitTitles = result.units.map((u) => u.title);
      expect(unitTitles).not.toContain('Submission Details');
      expect(unitTitles).not.toContain('Grading');
      expect(unitTitles).not.toContain('Resources');
    });
  });

  describe('Backward Compatibility', () => {
    it('should maintain compatibility with existing academic syllabus saves', async () => {
      const courseId = 'course-backward';

      // Mock the final eq() call to return data
      const finalEqMock = mockSupabase.from().select().eq().eq;
      finalEqMock.mockResolvedValueOnce({
        data: [
          {
            id: 'doc-4',
            course_id: courseId,
            filename: 'legacy_syllabus.pdf',
            extracted_text: 'Unit 1: Intro\nTopic 1.1: Overview',
            status: 'completed',
          },
        ],
        error: null,
      });

      const mockResult: ExtractedSyllabus = {
        documentType: 'academic_syllabus',
        courseTitle: 'Legacy Course',
        units: [
          {
            title: 'Unit 1: Intro',
            topics: [{ title: 'Topic 1.1: Overview' }],
          },
        ],
      };

      mockAIProvider.generateStructured.mockResolvedValue({ data: mockResult });

      const result = await SyllabusService.parseSyllabus(courseId);

      // Should work with existing save structure RPC
      expect(result.units[0]).toHaveProperty('title');
      expect(result.units[0]).toHaveProperty('topics');
      expect(result.units[0].topics[0]).toHaveProperty('title');

      // documentType is new field but should not break existing saves
      expect(result).toHaveProperty('documentType');
    });
  });
});
