import { describe, it, expect, beforeEach, vi } from 'vitest';
import { DiagramGenerationService } from '@/lib/services/diagram-generation.service';
import type { ConceptContent } from '@/lib/schemas/content';
import type { RetrievalContext } from '@/lib/services/retrieval.service';
import type { DiagramDSL } from '@/lib/schemas/diagram';
import * as aiModule from '@/lib/ai';

// Mock AI provider
vi.mock('@/lib/ai');
const mockCreateAIProvider = aiModule.createAIProvider as ReturnType<typeof vi.fn>;

describe('DiagramGenerationService', () => {
  const mockContext: RetrievalContext = {
    courseContext: {
      courseTitle: 'Operating Systems',
      unitTitle: 'Process Management',
      topicTitle: 'Process Scheduling',
      topicDescription: 'CPU scheduling algorithms',
    },
    chunks: [
      {
        content: 'Process scheduling is the method by which processes are assigned to run on the CPU.',
        source: { 
          documentId: 'doc1',
          filename: 'chapter3.pdf', 
          chunkId: 'chunk1',
          page: 42 
        },
        similarity: 0.9,
      },
    ],
  };

  const mockContent: ConceptContent = {
    title: 'Process Scheduling',
    definition: 'Process scheduling determines which process runs when on the CPU.',
    simpleExplanation: 'The OS decides which program gets to use the processor.',
    technicalExplanation: 'The scheduler uses various algorithms like FCFS, SJF, and Round Robin.',
    keyPoints: ['CPU utilization', 'Waiting time', 'Turnaround time'],
  };

  beforeEach(() => {
    vi.clearAllMocks();
    // Default environment setup
    process.env.GEMINI_API_KEY = 'test-key';
    process.env.GEMINI_MODEL = 'gemini-3.8-flash';
  });

  describe('generateDiagrams', () => {
    it('should generate valid flowchart diagram', async () => {
      const mockFlowchart: DiagramDSL = {
        version: '1.0',
        type: 'flowchart',
        title: 'FCFS Scheduling Process',
        nodes: [
          { id: 'start', label: 'Start', kind: 'start' },
          { id: 'check', label: 'Process Ready?', kind: 'decision' },
          { id: 'run', label: 'Execute Process', kind: 'process' },
          { id: 'end', label: 'End', kind: 'end' },
        ],
        connections: [
          { id: 'c1', from: 'start', to: 'check' },
          { id: 'c2', from: 'check', to: 'run', label: 'Yes' },
          { id: 'c3', from: 'check', to: 'end', label: 'No' },
          { id: 'c4', from: 'run', to: 'end' },
        ],
      };

      mockCreateAIProvider.mockReturnValue({
        generateStructured: vi.fn().mockResolvedValue({
          data: { diagrams: [mockFlowchart] },
        }),
      } as any);

      const result = await DiagramGenerationService.generateDiagrams(
        mockContext,
        mockContent,
        { maxDiagrams: 1, preferredTypes: ['flowchart'] }
      );

      expect(result.diagrams).toHaveLength(1);
      expect(result.diagrams[0].type).toBe('flowchart');
      expect(result.diagrams[0].title).toBe('FCFS Scheduling Process');
      expect(result.generatedAt).toBeDefined();
    });

    it('should generate valid state-machine diagram', async () => {
      const mockStateMachine: DiagramDSL = {
        version: '1.0',
        type: 'state-machine',
        title: 'Process State Transitions',
        nodes: [
          { id: 'new', label: 'New', kind: 'initial' },
          { id: 'ready', label: 'Ready', kind: 'state' },
          { id: 'running', label: 'Running', kind: 'state' },
          { id: 'terminated', label: 'Terminated', kind: 'final' },
        ],
        connections: [
          { id: 't1', from: 'new', to: 'ready', label: 'admitted' },
          { id: 't2', from: 'ready', to: 'running', label: 'scheduler dispatch' },
          { id: 't3', from: 'running', to: 'ready', label: 'interrupt' },
          { id: 't4', from: 'running', to: 'terminated', label: 'exit' },
        ],
      };

      mockCreateAIProvider.mockReturnValue({
        generateStructured: vi.fn().mockResolvedValue({
          data: { diagrams: [mockStateMachine] },
        }),
      } as any);

      const result = await DiagramGenerationService.generateDiagrams(
        mockContext,
        mockContent,
        { maxDiagrams: 1, preferredTypes: ['state-machine'] }
      );

      expect(result.diagrams).toHaveLength(1);
      expect(result.diagrams[0].type).toBe('state-machine');
      expect(result.diagrams[0].title).toBe('Process State Transitions');
    });

    it('should generate valid architecture diagram', async () => {
      const mockArchitecture: DiagramDSL = {
        version: '1.0',
        type: 'architecture',
        title: 'OS Scheduler Architecture',
        nodes: [
          { id: 'user', label: 'User Programs', kind: 'external' },
          { id: 'scheduler', label: 'CPU Scheduler', kind: 'component' },
          { id: 'queue', label: 'Ready Queue', kind: 'component' },
          { id: 'cpu', label: 'CPU', kind: 'component' },
        ],
        connections: [
          { id: 'c1', from: 'user', to: 'queue', relationship: 'submits' },
          { id: 'c2', from: 'scheduler', to: 'queue', relationship: 'reads from' },
          { id: 'c3', from: 'scheduler', to: 'cpu', relationship: 'dispatches to' },
        ],
      };

      mockCreateAIProvider.mockReturnValue({
        generateStructured: vi.fn().mockResolvedValue({
          data: { diagrams: [mockArchitecture] },
        }),
      } as any);

      const result = await DiagramGenerationService.generateDiagrams(
        mockContext,
        mockContent,
        { maxDiagrams: 1, preferredTypes: ['architecture'] }
      );

      expect(result.diagrams).toHaveLength(1);
      expect(result.diagrams[0].type).toBe('architecture');
      expect(result.diagrams[0].title).toBe('OS Scheduler Architecture');
    });

    it('should reject unsupported diagram types', async () => {
      const mockInvalidDiagram: any = {
        version: '1.0',
        type: 'gantt', // Unsupported type
        title: 'Invalid Diagram',
        nodes: [{ id: 'n1', label: 'Node', kind: 'task' }],
        connections: [],
      };

      mockCreateAIProvider.mockReturnValue({
        generateStructured: vi.fn().mockResolvedValue({
          data: { diagrams: [mockInvalidDiagram] },
        }),
      } as any);

      await expect(
        DiagramGenerationService.generateDiagrams(mockContext, mockContent)
      ).rejects.toThrow(/No valid diagrams generated/);
    });

    it('should reject diagrams with invalid structure', async () => {
      // Flowchart missing required start node
      const mockInvalidFlowchart: DiagramDSL = {
        version: '1.0',
        type: 'flowchart',
        title: 'Invalid Flowchart',
        nodes: [
          { id: 'step1', label: 'Step 1', kind: 'process' },
          { id: 'end', label: 'End', kind: 'end' },
        ],
        connections: [{ id: 'c1', from: 'step1', to: 'end' }],
      };

      mockCreateAIProvider.mockReturnValue({
        generateStructured: vi.fn().mockResolvedValue({
          data: { diagrams: [mockInvalidFlowchart] },
        }),
      } as any);

      await expect(
        DiagramGenerationService.generateDiagrams(mockContext, mockContent)
      ).rejects.toThrow(/No valid diagrams generated/);
    });

    it('should handle AI provider rate limit errors', async () => {
      mockCreateAIProvider.mockReturnValue({
        generateStructured: vi.fn().mockRejectedValue(new Error('rate limit exceeded')),
      } as any);

      await expect(
        DiagramGenerationService.generateDiagrams(mockContext, mockContent)
      ).rejects.toThrow(/rate limit exceeded/);
    });

    it('should handle AI provider configuration errors', async () => {
      delete process.env.GEMINI_API_KEY;

      mockCreateAIProvider.mockImplementation(() => {
        throw new Error('GEMINI_API_KEY not configured');
      });

      await expect(
        DiagramGenerationService.generateDiagrams(mockContext, mockContent)
      ).rejects.toThrow(/GEMINI_API_KEY/);
    });

    it('should filter out invalid diagrams and keep valid ones', async () => {
      const mockValidDiagram: DiagramDSL = {
        version: '1.0',
        type: 'flowchart',
        title: 'Valid Diagram',
        nodes: [
          { id: 'start', label: 'Start', kind: 'start' },
          { id: 'end', label: 'End', kind: 'end' },
        ],
        connections: [{ id: 'c1', from: 'start', to: 'end' }],
      };

      const mockInvalidDiagram: DiagramDSL = {
        version: '1.0',
        type: 'flowchart',
        title: 'Invalid Diagram',
        nodes: [{ id: 'step', label: 'Step', kind: 'process' }], // No start/end
        connections: [],
      };

      mockCreateAIProvider.mockReturnValue({
        generateStructured: vi.fn().mockResolvedValue({
          data: { diagrams: [mockValidDiagram, mockInvalidDiagram] },
        }),
      } as any);

      const result = await DiagramGenerationService.generateDiagrams(
        mockContext,
        mockContent,
        { maxDiagrams: 2 }
      );

      expect(result.diagrams).toHaveLength(1);
      expect(result.diagrams[0].title).toBe('Valid Diagram');
    });

    it('should respect maxDiagrams limit', async () => {
      const mockDiagram1: DiagramDSL = {
        version: '1.0',
        type: 'flowchart',
        title: 'Diagram 1',
        nodes: [
          { id: 'start', label: 'Start', kind: 'start' },
          { id: 'end', label: 'End', kind: 'end' },
        ],
        connections: [{ id: 'c1', from: 'start', to: 'end' }],
      };

      const mockDiagram2: DiagramDSL = {
        version: '1.0',
        type: 'state-machine',
        title: 'Diagram 2',
        nodes: [
          { id: 'initial', label: 'Initial', kind: 'initial' },
          { id: 'state1', label: 'State', kind: 'state' },
        ],
        connections: [{ id: 't1', from: 'initial', to: 'state1', label: 'start' }],
      };

      mockCreateAIProvider.mockReturnValue({
        generateStructured: vi.fn().mockResolvedValue({
          data: { diagrams: [mockDiagram1, mockDiagram2] },
        }),
      } as any);

      const result = await DiagramGenerationService.generateDiagrams(
        mockContext,
        mockContent,
        { maxDiagrams: 2 }
      );

      expect(result.diagrams.length).toBeLessThanOrEqual(2);
    });
  });

  describe('validateDiagrams', () => {
    it('should validate correct diagrams', () => {
      const validDiagrams: DiagramDSL[] = [
        {
          version: '1.0',
          type: 'flowchart',
          title: 'Valid Flowchart',
          nodes: [
            { id: 'start', label: 'Start', kind: 'start' },
            { id: 'end', label: 'End', kind: 'end' },
          ],
          connections: [{ id: 'c1', from: 'start', to: 'end' }],
        },
      ];

      const result = DiagramGenerationService.validateDiagrams(validDiagrams);

      expect(result.valid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    it('should detect unsupported diagram types', () => {
      const invalidDiagrams: any = [
        {
          version: '1.0',
          type: 'gantt-chart', // Unsupported
          title: 'Invalid Type',
          nodes: [],
          connections: [],
        },
      ];

      const result = DiagramGenerationService.validateDiagrams(invalidDiagrams);

      expect(result.valid).toBe(false);
      expect(result.errors.length).toBeGreaterThan(0);
      expect(result.errors[0]).toContain('Unsupported type');
    });

    it('should detect semantic validation errors', () => {
      const invalidDiagrams: DiagramDSL[] = [
        {
          version: '1.0',
          type: 'flowchart',
          title: 'Missing Start Node',
          nodes: [{ id: 'end', label: 'End', kind: 'end' }], // No start node
          connections: [],
        },
      ];

      const result = DiagramGenerationService.validateDiagrams(invalidDiagrams);

      expect(result.valid).toBe(false);
      expect(result.errors.length).toBeGreaterThan(0);
    });
  });

  describe('Extended Diagram Type Generation', () => {
    it('should generate valid tree diagram', async () => {
      const mockTreeDiagram: DiagramDSL = {
        version: '1.0',
        type: 'tree',
        title: 'Classification Tree',
        nodes: [
          { id: 'root', label: 'Root', kind: 'root' },
          { id: 'child1', label: 'Branch 1', kind: 'branch' },
          { id: 'child2', label: 'Branch 2', kind: 'leaf' },
        ],
        connections: [
          { id: 'c1', from: 'root', to: 'child1' },
          { id: 'c2', from: 'root', to: 'child2' },
        ],
      };

      mockCreateAIProvider.mockReturnValue({
        generateStructured: vi.fn().mockResolvedValue({
          data: { diagrams: [mockTreeDiagram] },
        }),
      } as any);

      const result = await DiagramGenerationService.generateDiagrams(
        mockContext,
        mockContent,
        { maxDiagrams: 1, preferredTypes: ['tree'] }
      );

      expect(result.diagrams).toHaveLength(1);
      expect(result.diagrams[0].type).toBe('tree');
      expect(result.diagrams[0].title).toBe('Classification Tree');
      expect(result.generatedAt).toBeDefined();
    });

    it('should generate valid concept-map diagram', async () => {
      const mockConceptMap: DiagramDSL = {
        version: '1.0',
        type: 'concept-map',
        title: 'Concepts and Relationships',
        nodes: [
          { id: 'c1', label: 'Concept A', kind: 'concept' },
          { id: 'c2', label: 'Concept B', kind: 'concept' },
          { id: 'c3', label: 'Concept C', kind: 'concept' },
        ],
        connections: [
          { id: 'conn1', from: 'c1', to: 'c2', label: 'causes' },
          { id: 'conn2', from: 'c2', to: 'c3', label: 'leads to' },
        ],
      };

      mockCreateAIProvider.mockReturnValue({
        generateStructured: vi.fn().mockResolvedValue({
          data: { diagrams: [mockConceptMap] },
        }),
      } as any);

      const result = await DiagramGenerationService.generateDiagrams(
        mockContext,
        mockContent,
        { maxDiagrams: 1, preferredTypes: ['concept-map'] }
      );

      expect(result.diagrams).toHaveLength(1);
      expect(result.diagrams[0].type).toBe('concept-map');
      expect(result.diagrams[0].title).toBe('Concepts and Relationships');
    });

    it('should generate valid timeline diagram', async () => {
      const mockTimeline: DiagramDSL = {
        version: '1.0',
        type: 'timeline',
        title: 'Historical Events',
        nodes: [
          { id: 'e1', label: 'Event 1', kind: 'event', metadata: { time: 1 } },
          { id: 'e2', label: 'Event 2', kind: 'event', metadata: { time: 2 } },
          { id: 'e3', label: 'Event 3', kind: 'event', metadata: { time: 3 } },
        ],
        connections: [],
      };

      mockCreateAIProvider.mockReturnValue({
        generateStructured: vi.fn().mockResolvedValue({
          data: { diagrams: [mockTimeline] },
        }),
      } as any);

      const result = await DiagramGenerationService.generateDiagrams(
        mockContext,
        mockContent,
        { maxDiagrams: 1, preferredTypes: ['timeline'] }
      );

      expect(result.diagrams).toHaveLength(1);
      expect(result.diagrams[0].type).toBe('timeline');
      expect(result.diagrams[0].title).toBe('Historical Events');
    });

    it('should respect maxDiagrams with new types', async () => {
      const mockDiagram1: DiagramDSL = {
        version: '1.0',
        type: 'tree',
        title: 'Tree Diagram',
        nodes: [
          { id: 'root', label: 'Root', kind: 'root' },
          { id: 'child', label: 'Child', kind: 'leaf' },
        ],
        connections: [{ id: 'c1', from: 'root', to: 'child' }],
      };

      const mockDiagram2: DiagramDSL = {
        version: '1.0',
        type: 'concept-map',
        title: 'Concept Map',
        nodes: [
          { id: 'c1', label: 'Concept', kind: 'concept' },
        ],
        connections: [],
      };

      mockCreateAIProvider.mockReturnValue({
        generateStructured: vi.fn().mockResolvedValue({
          data: { diagrams: [mockDiagram1, mockDiagram2] },
        }),
      } as any);

      const result = await DiagramGenerationService.generateDiagrams(
        mockContext,
        mockContent,
        { maxDiagrams: 2, preferredTypes: ['tree', 'concept-map'] }
      );

      expect(result.diagrams.length).toBeLessThanOrEqual(2);
      expect(result.diagrams).toContainEqual(expect.objectContaining({ type: 'tree' }));
      expect(result.diagrams).toContainEqual(expect.objectContaining({ type: 'concept-map' }));
    });
  });
});
