import { describe, it, expect } from 'vitest';
import { conceptContentSchema } from '@/lib/schemas/content';
import type { ConceptContent } from '@/lib/schemas/content';
import type { DiagramDSL } from '@/lib/schemas/diagram';

/**
 * Integration test for content with diagrams persistence
 * Verifies that content with diagrams can be:
 * 1. Validated with the schema
 * 2. Serialized to JSON (for database storage)
 * 3. Deserialized from JSON
 * 4. Re-validated after round-trip
 */
describe('Content with Diagrams Persistence', () => {
  const sampleDiagram: DiagramDSL = {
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
      { id: 'c3', from: 'running', to: 'ready', label: 'interrupt' },
      { id: 'c4', from: 'running', to: 'terminated', label: 'exit' },
    ],
  };

  it('should survive JSON round-trip (database persistence)', () => {
    const originalContent: ConceptContent = {
      title: 'Process Scheduling',
      definition: 'The method by which processes are given access to system resources',
      simpleExplanation: 'CPU scheduling determines which process runs next',
      technicalExplanation: 'The scheduler uses algorithms like FCFS, SJF, Priority, Round Robin',
      keyPoints: ['Fair allocation', 'Minimize waiting time', 'Maximize throughput'],
      diagrams: [sampleDiagram],
    };

    // Validate original
    const originalValidation = conceptContentSchema.safeParse(originalContent);
    expect(originalValidation.success).toBe(true);

    // Simulate database storage (JSON serialization)
    const jsonString = JSON.stringify(originalContent);
    expect(jsonString).toContain('Process States');
    expect(jsonString).toContain('state-machine');

    // Simulate database retrieval (JSON deserialization)
    const retrieved = JSON.parse(jsonString);

    // Validate retrieved content
    const retrievedValidation = conceptContentSchema.safeParse(retrieved);
    expect(retrievedValidation.success).toBe(true);

    if (retrievedValidation.success) {
      expect(retrievedValidation.data.diagrams).toHaveLength(1);
      expect(retrievedValidation.data.diagrams?.[0].title).toBe('Process States');
      expect(retrievedValidation.data.diagrams?.[0].nodes).toHaveLength(4);
      expect(retrievedValidation.data.diagrams?.[0].connections).toHaveLength(4);
    }
  });

  it('should handle content without diagrams after database retrieval', () => {
    const contentWithoutDiagrams: ConceptContent = {
      title: 'Process Scheduling',
      definition: 'The method by which processes are given access to system resources',
      simpleExplanation: 'CPU scheduling determines which process runs next',
    };

    // Validate original
    const originalValidation = conceptContentSchema.safeParse(contentWithoutDiagrams);
    expect(originalValidation.success).toBe(true);

    // Simulate database round-trip
    const jsonString = JSON.stringify(contentWithoutDiagrams);
    const retrieved = JSON.parse(jsonString);

    // Validate retrieved content
    const retrievedValidation = conceptContentSchema.safeParse(retrieved);
    expect(retrievedValidation.success).toBe(true);

    if (retrievedValidation.success) {
      expect(retrievedValidation.data.diagrams).toBeUndefined();
      expect(retrievedValidation.data.title).toBe('Process Scheduling');
    }
  });

  it('should preserve diagram metadata through round-trip', () => {
    const diagramWithMetadata: DiagramDSL = {
      version: '1.0',
      type: 'flowchart',
      title: 'Scheduling Decision',
      nodes: [
        { id: 'start', label: 'Start', kind: 'start' },
        { id: 'end', label: 'End', kind: 'end' },
      ],
      connections: [{ id: 'c1', from: 'start', to: 'end' }],
      metadata: {
        author: 'system',
        complexity: 'simple',
        tags: ['basic', 'intro'],
      },
    };

    const content: ConceptContent = {
      title: 'Process Scheduling',
      definition: 'Test definition',
      diagrams: [diagramWithMetadata],
    };

    // Round-trip
    const jsonString = JSON.stringify(content);
    const retrieved = JSON.parse(jsonString);
    const validation = conceptContentSchema.safeParse(retrieved);

    expect(validation.success).toBe(true);
    if (validation.success) {
      expect(validation.data.diagrams?.[0].metadata).toBeDefined();
      expect(validation.data.diagrams?.[0].metadata?.author).toBe('system');
      expect(validation.data.diagrams?.[0].metadata?.complexity).toBe('simple');
    }
  });

  it('should preserve diagram annotations through round-trip', () => {
    const diagramWithAnnotations: DiagramDSL = {
      version: '1.0',
      type: 'architecture',
      title: 'System Architecture',
      nodes: [
        { id: 'scheduler', label: 'Scheduler', kind: 'component' },
        { id: 'cpu', label: 'CPU', kind: 'component' },
      ],
      connections: [{ id: 'c1', from: 'scheduler', to: 'cpu', relationship: 'dispatches-to' }],
      annotations: [
        {
          id: 'note1',
          content: 'The scheduler is the core component',
          targetNodeIds: ['scheduler'],
          position: 'top',
        },
      ],
    };

    const content: ConceptContent = {
      title: 'Process Scheduling',
      definition: 'Test definition',
      diagrams: [diagramWithAnnotations],
    };

    // Round-trip
    const jsonString = JSON.stringify(content);
    const retrieved = JSON.parse(jsonString);
    const validation = conceptContentSchema.safeParse(retrieved);

    expect(validation.success).toBe(true);
    if (validation.success) {
      expect(validation.data.diagrams?.[0].annotations).toHaveLength(1);
      expect(validation.data.diagrams?.[0].annotations?.[0].content).toBe(
        'The scheduler is the core component'
      );
    }
  });

  it('should handle mixed content with and without diagrams', () => {
    // Simulate a database with mixed content records
    const contentRecords = [
      {
        id: '1',
        topic_id: 'topic-1',
        content_data: {
          title: 'Topic 1',
          definition: 'Definition 1',
          diagrams: [sampleDiagram],
        },
      },
      {
        id: '2',
        topic_id: 'topic-2',
        content_data: {
          title: 'Topic 2',
          definition: 'Definition 2',
          // No diagrams field
        },
      },
      {
        id: '3',
        topic_id: 'topic-3',
        content_data: {
          title: 'Topic 3',
          definition: 'Definition 3',
          diagrams: [], // Empty array
        },
      },
    ];

    // Validate all records
    for (const record of contentRecords) {
      const validation = conceptContentSchema.safeParse(record.content_data);
      expect(validation.success).toBe(true);
    }

    // Verify specific expectations
    const validation1 = conceptContentSchema.safeParse(contentRecords[0].content_data);
    if (validation1.success) {
      expect(validation1.data.diagrams).toHaveLength(1);
    }

    const validation2 = conceptContentSchema.safeParse(contentRecords[1].content_data);
    if (validation2.success) {
      expect(validation2.data.diagrams).toBeUndefined();
    }

    const validation3 = conceptContentSchema.safeParse(contentRecords[2].content_data);
    if (validation3.success) {
      expect(validation3.data.diagrams).toHaveLength(0);
    }
  });
});
