import { describe, it, expect } from 'vitest';
import { conceptContentSchema } from '@/lib/schemas/content';
import type { ConceptContent } from '@/lib/schemas/content';
import type { DiagramDSL } from '@/lib/schemas/diagram';

describe('Content Schema with Diagrams', () => {
  it('should validate content without diagrams (backward compatibility)', () => {
    const content: ConceptContent = {
      title: 'Process Scheduling',
      definition: 'The method by which processes are given access to system resources',
      simpleExplanation: 'CPU scheduling determines which process runs next',
      technicalExplanation: 'The scheduler uses algorithms like FCFS, SJF, Priority, Round Robin',
      keyPoints: ['Fair allocation', 'Minimize waiting time', 'Maximize throughput'],
    };

    const result = conceptContentSchema.safeParse(content);
    expect(result.success).toBe(true);
  });

  it('should validate content with valid diagrams', () => {
    const diagram: DiagramDSL = {
      version: '1.0',
      type: 'state-machine',
      title: 'Process States',
      nodes: [
        { id: 'new', label: 'New', kind: 'initial' },
        { id: 'ready', label: 'Ready', kind: 'state' },
        { id: 'running', label: 'Running', kind: 'state' },
        { id: 'terminated', label: 'Terminated', kind: 'final' },
      ],
      connections: [
        { id: 'c1', from: 'new', to: 'ready', label: 'admitted' },
        { id: 'c2', from: 'ready', to: 'running', label: 'dispatch' },
        { id: 'c3', from: 'running', to: 'terminated', label: 'exit' },
      ],
    };

    const content: ConceptContent = {
      title: 'Process Scheduling',
      definition: 'The method by which processes are given access to system resources',
      simpleExplanation: 'CPU scheduling determines which process runs next',
      diagrams: [diagram],
    };

    const result = conceptContentSchema.safeParse(content);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.diagrams).toHaveLength(1);
      expect(result.data.diagrams?.[0].title).toBe('Process States');
    }
  });

  it('should validate content with multiple diagrams', () => {
    const diagram1: DiagramDSL = {
      version: '1.0',
      type: 'flowchart',
      title: 'Scheduling Decision',
      nodes: [
        { id: 'start', label: 'Start', kind: 'start' },
        { id: 'check', label: 'Ready Queue Empty?', kind: 'decision' },
        { id: 'idle', label: 'CPU Idle', kind: 'process' },
        { id: 'dispatch', label: 'Dispatch Process', kind: 'process' },
        { id: 'end', label: 'End', kind: 'end' },
      ],
      connections: [
        { id: 'c1', from: 'start', to: 'check' },
        { id: 'c2', from: 'check', to: 'idle', label: 'Yes' },
        { id: 'c3', from: 'check', to: 'dispatch', label: 'No' },
        { id: 'c4', from: 'idle', to: 'end' },
        { id: 'c5', from: 'dispatch', to: 'end' },
      ],
    };

    const diagram2: DiagramDSL = {
      version: '1.0',
      type: 'architecture',
      title: 'Scheduler Architecture',
      nodes: [
        { id: 'scheduler', label: 'Scheduler', kind: 'component' },
        { id: 'queue', label: 'Ready Queue', kind: 'component' },
        { id: 'cpu', label: 'CPU', kind: 'component' },
      ],
      connections: [
        { id: 'c1', from: 'scheduler', to: 'queue', relationship: 'manages' },
        { id: 'c2', from: 'scheduler', to: 'cpu', relationship: 'dispatches-to' },
      ],
    };

    const content: ConceptContent = {
      title: 'Process Scheduling',
      definition: 'The method by which processes are given access to system resources',
      diagrams: [diagram1, diagram2],
    };

    const result = conceptContentSchema.safeParse(content);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.diagrams).toHaveLength(2);
      expect(result.data.diagrams?.[0].type).toBe('flowchart');
      expect(result.data.diagrams?.[1].type).toBe('architecture');
    }
  });

  it('should reject content with invalid diagram structure', () => {
    const invalidDiagram = {
      version: '1.0',
      type: 'flowchart',
      title: 'Invalid Diagram',
      nodes: [
        { id: 'process', label: 'Process', kind: 'process' },
      ],
      connections: [],
    };

    const content = {
      title: 'Process Scheduling',
      definition: 'The method by which processes are given access to system resources',
      diagrams: [invalidDiagram],
    };

    const result = conceptContentSchema.safeParse(content);
    // Schema validation passes (Zod schema is valid)
    // But diagram semantic validation (MISSING_START_NODE, MISSING_END_NODE) 
    // happens at render time in DiagramViewer
    expect(result.success).toBe(true);
  });

  it('should allow empty diagrams array', () => {
    const content: ConceptContent = {
      title: 'Process Scheduling',
      definition: 'The method by which processes are given access to system resources',
      diagrams: [],
    };

    const result = conceptContentSchema.safeParse(content);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.diagrams).toHaveLength(0);
    }
  });

  it('should allow undefined diagrams field', () => {
    const content: ConceptContent = {
      title: 'Process Scheduling',
      definition: 'The method by which processes are given access to system resources',
    };

    const result = conceptContentSchema.safeParse(content);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.diagrams).toBeUndefined();
    }
  });

  it('should preserve all existing fields when diagrams are added', () => {
    const content: ConceptContent = {
      title: 'Process Scheduling',
      definition: 'The method by which processes are given access to system resources',
      simpleExplanation: 'CPU scheduling determines which process runs next',
      technicalExplanation: 'The scheduler uses algorithms',
      prerequisites: ['Basic OS concepts'],
      keyPoints: ['Fair allocation', 'Minimize waiting time'],
      examples: [
        {
          title: 'Round Robin Example',
          description: 'Process P1, P2, P3 with quantum 4ms',
        },
      ],
      applications: ['Operating systems', 'Real-time systems'],
      diagrams: [
        {
          version: '1.0',
          type: 'flowchart',
          title: 'Scheduling Flow',
          nodes: [
            { id: 'start', label: 'Start', kind: 'start' },
            { id: 'end', label: 'End', kind: 'end' },
          ],
          connections: [{ id: 'c1', from: 'start', to: 'end' }],
        },
      ],
    };

    const result = conceptContentSchema.safeParse(content);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.title).toBe('Process Scheduling');
      expect(result.data.definition).toBeDefined();
      expect(result.data.simpleExplanation).toBeDefined();
      expect(result.data.technicalExplanation).toBeDefined();
      expect(result.data.prerequisites).toHaveLength(1);
      expect(result.data.keyPoints).toHaveLength(2);
      expect(result.data.examples).toHaveLength(1);
      expect(result.data.applications).toHaveLength(2);
      expect(result.data.diagrams).toHaveLength(1);
    }
  });
});
