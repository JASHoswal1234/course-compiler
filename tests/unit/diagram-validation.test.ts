import { describe, it, expect } from 'vitest';
import {
  diagramDSLSchema,
  validateDiagram,
  validateDiagramStructure,
  validateFlowchart,
  validateStateMachine,
  validateTree,
  validateGantt,
  type DiagramDSL,
} from '@/lib/schemas/diagram';

describe('Diagram DSL Schema Validation', () => {
  describe('Base Schema Validation', () => {
    it('should validate a minimal valid diagram', () => {
      const diagram: DiagramDSL = {
        version: '1.0',
        type: 'flowchart',
        title: 'Test Diagram',
        nodes: [
          { id: 'start', label: 'Start', kind: 'start' },
          { id: 'end', label: 'End', kind: 'end' },
        ],
        connections: [
          { id: 'c1', from: 'start', to: 'end' },
        ],
        annotations: [],
      };

      const result = diagramDSLSchema.safeParse(diagram);
      expect(result.success).toBe(true);
    });

    it('should reject diagram with invalid version', () => {
      const diagram = {
        version: '2.0',
        type: 'flowchart',
        title: 'Test',
        nodes: [],
        connections: [],
      };

      const result = diagramDSLSchema.safeParse(diagram);
      expect(result.success).toBe(false);
    });

    it('should reject diagram with invalid type', () => {
      const diagram = {
        version: '1.0',
        type: 'invalid-type',
        title: 'Test',
        nodes: [],
        connections: [],
      };

      const result = diagramDSLSchema.safeParse(diagram);
      expect(result.success).toBe(false);
    });

    it('should reject diagram with empty title', () => {
      const diagram = {
        version: '1.0',
        type: 'flowchart',
        title: '',
        nodes: [],
        connections: [],
      };

      const result = diagramDSLSchema.safeParse(diagram);
      expect(result.success).toBe(false);
    });

    it('should validate diagram with animation', () => {
      const diagram: DiagramDSL = {
        version: '1.0',
        type: 'flowchart',
        title: 'Animated Diagram',
        nodes: [
          { id: 'n1', label: 'Node 1', kind: 'process' },
          { id: 'n2', label: 'Node 2', kind: 'process' },
        ],
        connections: [
          { id: 'c1', from: 'n1', to: 'n2' },
        ],
        annotations: [],
        animation: {
          steps: [
            {
              highlightNodes: ['n1'],
              explanation: 'Step 1',
              duration: 2000,
            },
            {
              highlightNodes: ['n2'],
              highlightConnections: ['c1'],
              explanation: 'Step 2',
            },
          ],
        },
      };

      const result = diagramDSLSchema.safeParse(diagram);
      expect(result.success).toBe(true);
    });

    it('should validate diagram with annotations', () => {
      const diagram: DiagramDSL = {
        version: '1.0',
        type: 'graph',
        title: 'Annotated Diagram',
        nodes: [
          { id: 'n1', label: 'Node 1', kind: 'node' },
        ],
        connections: [],
        annotations: [
          {
            id: 'a1',
            content: 'Important note',
            targetNodeIds: ['n1'],
            position: 'top',
          },
        ],
      };

      const result = diagramDSLSchema.safeParse(diagram);
      expect(result.success).toBe(true);
    });
  });

  describe('Structure Validation', () => {
    it('should detect duplicate node IDs', () => {
      const diagram: DiagramDSL = {
        version: '1.0',
        type: 'graph',
        title: 'Test',
        nodes: [
          { id: 'n1', label: 'Node 1', kind: 'node' },
          { id: 'n1', label: 'Node 1 duplicate', kind: 'node' },
        ],
        connections: [],
      };

      const result = validateDiagramStructure(diagram);
      expect(result.valid).toBe(false);
      expect(result.errors).toHaveLength(1);
      expect(result.errors[0].code).toBe('DUPLICATE_NODE_ID');
    });

    it('should detect duplicate connection IDs', () => {
      const diagram: DiagramDSL = {
        version: '1.0',
        type: 'graph',
        title: 'Test',
        nodes: [
          { id: 'n1', label: 'Node 1', kind: 'node' },
          { id: 'n2', label: 'Node 2', kind: 'node' },
        ],
        connections: [
          { id: 'c1', from: 'n1', to: 'n2' },
          { id: 'c1', from: 'n2', to: 'n1' },
        ],
      };

      const result = validateDiagramStructure(diagram);
      expect(result.valid).toBe(false);
      expect(result.errors).toHaveLength(1);
      expect(result.errors[0].code).toBe('DUPLICATE_CONNECTION_ID');
    });

    it('should detect invalid node references in connections', () => {
      const diagram: DiagramDSL = {
        version: '1.0',
        type: 'graph',
        title: 'Test',
        nodes: [
          { id: 'n1', label: 'Node 1', kind: 'node' },
        ],
        connections: [
          { id: 'c1', from: 'n1', to: 'nonexistent' },
        ],
      };

      const result = validateDiagramStructure(diagram);
      expect(result.valid).toBe(false);
      expect(result.errors).toHaveLength(1);
      expect(result.errors[0].code).toBe('INVALID_NODE_REFERENCE');
    });

    it('should detect invalid node references in animation', () => {
      const diagram: DiagramDSL = {
        version: '1.0',
        type: 'graph',
        title: 'Test',
        nodes: [
          { id: 'n1', label: 'Node 1', kind: 'node' },
        ],
        connections: [],
        animation: {
          steps: [
            {
              highlightNodes: ['nonexistent'],
              explanation: 'Invalid step',
            },
          ],
        },
      };

      const result = validateDiagramStructure(diagram);
      expect(result.valid).toBe(false);
      expect(result.errors).toHaveLength(1);
      expect(result.errors[0].code).toBe('INVALID_ANIMATION_NODE_REFERENCE');
    });

    it('should detect invalid connection references in animation', () => {
      const diagram: DiagramDSL = {
        version: '1.0',
        type: 'graph',
        title: 'Test',
        nodes: [
          { id: 'n1', label: 'Node 1', kind: 'node' },
        ],
        connections: [
          { id: 'c1', from: 'n1', to: 'n1' },
        ],
        animation: {
          steps: [
            {
              highlightConnections: ['nonexistent'],
              explanation: 'Invalid step',
            },
          ],
        },
      };

      const result = validateDiagramStructure(diagram);
      expect(result.valid).toBe(false);
      expect(result.errors).toHaveLength(1);
      expect(result.errors[0].code).toBe('INVALID_ANIMATION_CONNECTION_REFERENCE');
    });

    it('should detect invalid node references in annotations', () => {
      const diagram: DiagramDSL = {
        version: '1.0',
        type: 'graph',
        title: 'Test',
        nodes: [
          { id: 'n1', label: 'Node 1', kind: 'node' },
        ],
        connections: [],
        annotations: [
          {
            id: 'a1',
            content: 'Test',
            targetNodeIds: ['nonexistent'],
          },
        ],
      };

      const result = validateDiagramStructure(diagram);
      expect(result.valid).toBe(false);
      expect(result.errors).toHaveLength(1);
      expect(result.errors[0].code).toBe('INVALID_ANNOTATION_NODE_REFERENCE');
    });

    it('should validate correct diagram structure', () => {
      const diagram: DiagramDSL = {
        version: '1.0',
        type: 'graph',
        title: 'Valid Diagram',
        nodes: [
          { id: 'n1', label: 'Node 1', kind: 'node' },
          { id: 'n2', label: 'Node 2', kind: 'node' },
        ],
        connections: [
          { id: 'c1', from: 'n1', to: 'n2' },
        ],
      };

      const result = validateDiagramStructure(diagram);
      expect(result.valid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });
  });

  describe('Flowchart Validation', () => {
    it('should require exactly one start node', () => {
      const diagram: DiagramDSL = {
        version: '1.0',
        type: 'flowchart',
        title: 'Test',
        nodes: [
          { id: 'end', label: 'End', kind: 'end' },
        ],
        connections: [],
      };

      const result = validateFlowchart(diagram);
      expect(result.valid).toBe(false);
      expect(result.errors.some((e) => e.code === 'MISSING_START_NODE')).toBe(true);
    });

    it('should reject multiple start nodes', () => {
      const diagram: DiagramDSL = {
        version: '1.0',
        type: 'flowchart',
        title: 'Test',
        nodes: [
          { id: 'start1', label: 'Start 1', kind: 'start' },
          { id: 'start2', label: 'Start 2', kind: 'start' },
          { id: 'end', label: 'End', kind: 'end' },
        ],
        connections: [],
      };

      const result = validateFlowchart(diagram);
      expect(result.valid).toBe(false);
      expect(result.errors.some((e) => e.code === 'MULTIPLE_START_NODES')).toBe(true);
    });

    it('should require at least one end node', () => {
      const diagram: DiagramDSL = {
        version: '1.0',
        type: 'flowchart',
        title: 'Test',
        nodes: [
          { id: 'start', label: 'Start', kind: 'start' },
        ],
        connections: [],
      };

      const result = validateFlowchart(diagram);
      expect(result.valid).toBe(false);
      expect(result.errors.some((e) => e.code === 'MISSING_END_NODE')).toBe(true);
    });

    it('should require decision nodes to have at least 2 outgoing connections', () => {
      const diagram: DiagramDSL = {
        version: '1.0',
        type: 'flowchart',
        title: 'Test',
        nodes: [
          { id: 'start', label: 'Start', kind: 'start' },
          { id: 'decision', label: 'Decision', kind: 'decision' },
          { id: 'end', label: 'End', kind: 'end' },
        ],
        connections: [
          { id: 'c1', from: 'start', to: 'decision' },
          { id: 'c2', from: 'decision', to: 'end' },
        ],
      };

      const result = validateFlowchart(diagram);
      expect(result.valid).toBe(false);
      expect(result.errors.some((e) => e.code === 'INVALID_DECISION_NODE')).toBe(true);
    });

    it('should require non-end nodes to have outgoing connections', () => {
      const diagram: DiagramDSL = {
        version: '1.0',
        type: 'flowchart',
        title: 'Test',
        nodes: [
          { id: 'start', label: 'Start', kind: 'start' },
          { id: 'process', label: 'Process', kind: 'process' },
          { id: 'end', label: 'End', kind: 'end' },
        ],
        connections: [
          { id: 'c1', from: 'start', to: 'process' },
        ],
      };

      const result = validateFlowchart(diagram);
      expect(result.valid).toBe(false);
      expect(result.errors.some((e) => e.code === 'DANGLING_NODE')).toBe(true);
    });

    it('should validate correct flowchart', () => {
      const diagram: DiagramDSL = {
        version: '1.0',
        type: 'flowchart',
        title: 'Valid Flowchart',
        nodes: [
          { id: 'start', label: 'Start', kind: 'start' },
          { id: 'decision', label: 'Check?', kind: 'decision' },
          { id: 'process1', label: 'Process A', kind: 'process' },
          { id: 'process2', label: 'Process B', kind: 'process' },
          { id: 'end', label: 'End', kind: 'end' },
        ],
        connections: [
          { id: 'c1', from: 'start', to: 'decision' },
          { id: 'c2', from: 'decision', to: 'process1', label: 'Yes' },
          { id: 'c3', from: 'decision', to: 'process2', label: 'No' },
          { id: 'c4', from: 'process1', to: 'end' },
          { id: 'c5', from: 'process2', to: 'end' },
        ],
      };

      const result = validateFlowchart(diagram);
      expect(result.valid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });
  });

  describe('State Machine Validation', () => {
    it('should require exactly one initial state', () => {
      const diagram: DiagramDSL = {
        version: '1.0',
        type: 'state-machine',
        title: 'Test',
        nodes: [
          { id: 's1', label: 'State 1', kind: 'state' },
        ],
        connections: [],
      };

      const result = validateStateMachine(diagram);
      expect(result.valid).toBe(false);
      expect(result.errors.some((e) => e.code === 'MISSING_INITIAL_STATE')).toBe(true);
    });

    it('should reject multiple initial states', () => {
      const diagram: DiagramDSL = {
        version: '1.0',
        type: 'state-machine',
        title: 'Test',
        nodes: [
          { id: 'init1', label: 'Initial 1', kind: 'initial' },
          { id: 'init2', label: 'Initial 2', kind: 'initial' },
        ],
        connections: [],
      };

      const result = validateStateMachine(diagram);
      expect(result.valid).toBe(false);
      expect(result.errors.some((e) => e.code === 'MULTIPLE_INITIAL_STATES')).toBe(true);
    });

    it('should require all transitions to have labels', () => {
      const diagram: DiagramDSL = {
        version: '1.0',
        type: 'state-machine',
        title: 'Test',
        nodes: [
          { id: 'init', label: 'Initial', kind: 'initial' },
          { id: 's1', label: 'State 1', kind: 'state' },
        ],
        connections: [
          { id: 'c1', from: 'init', to: 's1' },
        ],
      };

      const result = validateStateMachine(diagram);
      expect(result.valid).toBe(false);
      expect(result.errors.some((e) => e.code === 'MISSING_TRANSITION_LABEL')).toBe(true);
    });

    it('should validate correct state machine', () => {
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

      const result = validateStateMachine(diagram);
      expect(result.valid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });
  });

  describe('Tree Validation', () => {
    it('should require exactly one root node', () => {
      const diagram: DiagramDSL = {
        version: '1.0',
        type: 'tree',
        title: 'Test',
        nodes: [
          { id: 'n1', label: 'Node 1', kind: 'leaf' },
        ],
        connections: [],
      };

      const result = validateTree(diagram);
      expect(result.valid).toBe(false);
      expect(result.errors.some((e) => e.code === 'MISSING_ROOT_NODE')).toBe(true);
    });

    it('should reject multiple root nodes', () => {
      const diagram: DiagramDSL = {
        version: '1.0',
        type: 'tree',
        title: 'Test',
        nodes: [
          { id: 'root1', label: 'Root 1', kind: 'root' },
          { id: 'root2', label: 'Root 2', kind: 'root' },
        ],
        connections: [],
      };

      const result = validateTree(diagram);
      expect(result.valid).toBe(false);
      expect(result.errors.some((e) => e.code === 'MULTIPLE_ROOT_NODES')).toBe(true);
    });

    it('should reject root with incoming connections', () => {
      const diagram: DiagramDSL = {
        version: '1.0',
        type: 'tree',
        title: 'Test',
        nodes: [
          { id: 'root', label: 'Root', kind: 'root' },
          { id: 'n1', label: 'Node 1', kind: 'internal' },
        ],
        connections: [
          { id: 'c1', from: 'n1', to: 'root' },
        ],
      };

      const result = validateTree(diagram);
      expect(result.valid).toBe(false);
      expect(result.errors.some((e) => e.code === 'ROOT_HAS_INCOMING')).toBe(true);
    });

    it('should require non-root nodes to have exactly one parent', () => {
      const diagram: DiagramDSL = {
        version: '1.0',
        type: 'tree',
        title: 'Test',
        nodes: [
          { id: 'root', label: 'Root', kind: 'root' },
          { id: 'n1', label: 'Node 1', kind: 'leaf' },
        ],
        connections: [],
      };

      const result = validateTree(diagram);
      expect(result.valid).toBe(false);
      expect(result.errors.some((e) => e.code === 'MISSING_PARENT')).toBe(true);
    });

    it('should reject nodes with multiple parents', () => {
      const diagram: DiagramDSL = {
        version: '1.0',
        type: 'tree',
        title: 'Test',
        nodes: [
          { id: 'root', label: 'Root', kind: 'root' },
          { id: 'n1', label: 'Node 1', kind: 'internal' },
          { id: 'n2', label: 'Node 2', kind: 'internal' },
          { id: 'child', label: 'Child', kind: 'leaf' },
        ],
        connections: [
          { id: 'c1', from: 'root', to: 'n1' },
          { id: 'c2', from: 'root', to: 'n2' },
          { id: 'c3', from: 'n1', to: 'child' },
          { id: 'c4', from: 'n2', to: 'child' },
        ],
      };

      const result = validateTree(diagram);
      expect(result.valid).toBe(false);
      expect(result.errors.some((e) => e.code === 'MULTIPLE_PARENTS')).toBe(true);
    });

    it('should detect cycles in tree', () => {
      const diagram: DiagramDSL = {
        version: '1.0',
        type: 'tree',
        title: 'Test',
        nodes: [
          { id: 'root', label: 'Root', kind: 'root' },
          { id: 'n1', label: 'Node 1', kind: 'internal' },
          { id: 'n2', label: 'Node 2', kind: 'internal' },
        ],
        connections: [
          { id: 'c1', from: 'root', to: 'n1' },
          { id: 'c2', from: 'n1', to: 'n2' },
          { id: 'c3', from: 'n2', to: 'n1' },
        ],
      };

      const result = validateTree(diagram);
      expect(result.valid).toBe(false);
      expect(result.errors.some((e) => e.code === 'TREE_HAS_CYCLE')).toBe(true);
    });

    it('should validate correct tree', () => {
      const diagram: DiagramDSL = {
        version: '1.0',
        type: 'tree',
        title: 'Binary Tree',
        nodes: [
          { id: 'root', label: '50', kind: 'root' },
          { id: 'left', label: '30', kind: 'internal' },
          { id: 'right', label: '70', kind: 'internal' },
          { id: 'll', label: '20', kind: 'leaf' },
          { id: 'lr', label: '40', kind: 'leaf' },
        ],
        connections: [
          { id: 'c1', from: 'root', to: 'left' },
          { id: 'c2', from: 'root', to: 'right' },
          { id: 'c3', from: 'left', to: 'll' },
          { id: 'c4', from: 'left', to: 'lr' },
        ],
      };

      const result = validateTree(diagram);
      expect(result.valid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });
  });

  describe('Gantt Chart Validation', () => {
    it('should require time metadata on all nodes', () => {
      const diagram: DiagramDSL = {
        version: '1.0',
        type: 'gantt',
        title: 'Test',
        nodes: [
          { id: 'p1', label: 'Process 1', kind: 'process' },
        ],
        connections: [],
      };

      const result = validateGantt(diagram);
      expect(result.valid).toBe(false);
      expect(result.errors.some((e) => e.code === 'MISSING_TIME_METADATA')).toBe(true);
    });

    it('should require numeric startTime', () => {
      const diagram: DiagramDSL = {
        version: '1.0',
        type: 'gantt',
        title: 'Test',
        nodes: [
          {
            id: 'p1',
            label: 'Process 1',
            kind: 'process',
            metadata: { startTime: 'invalid', endTime: 5 },
          },
        ],
        connections: [],
      };

      const result = validateGantt(diagram);
      expect(result.valid).toBe(false);
      expect(result.errors.some((e) => e.code === 'INVALID_START_TIME')).toBe(true);
    });

    it('should require numeric endTime', () => {
      const diagram: DiagramDSL = {
        version: '1.0',
        type: 'gantt',
        title: 'Test',
        nodes: [
          {
            id: 'p1',
            label: 'Process 1',
            kind: 'process',
            metadata: { startTime: 0, endTime: 'invalid' },
          },
        ],
        connections: [],
      };

      const result = validateGantt(diagram);
      expect(result.valid).toBe(false);
      expect(result.errors.some((e) => e.code === 'INVALID_END_TIME')).toBe(true);
    });

    it('should require endTime > startTime', () => {
      const diagram: DiagramDSL = {
        version: '1.0',
        type: 'gantt',
        title: 'Test',
        nodes: [
          {
            id: 'p1',
            label: 'Process 1',
            kind: 'process',
            metadata: { startTime: 5, endTime: 3 },
          },
        ],
        connections: [],
      };

      const result = validateGantt(diagram);
      expect(result.valid).toBe(false);
      expect(result.errors.some((e) => e.code === 'INVALID_TIME_RANGE')).toBe(true);
    });

    it('should validate correct gantt chart', () => {
      const diagram: DiagramDSL = {
        version: '1.0',
        type: 'gantt',
        title: 'CPU Scheduling',
        nodes: [
          {
            id: 'p1',
            label: 'P1',
            kind: 'process',
            metadata: { startTime: 0, endTime: 4 },
          },
          {
            id: 'p2',
            label: 'P2',
            kind: 'process',
            metadata: { startTime: 4, endTime: 7 },
          },
        ],
        connections: [],
      };

      const result = validateGantt(diagram);
      expect(result.valid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });
  });

  describe('Full Diagram Validation', () => {
    it('should validate complete diagram with structure and type rules', () => {
      const diagram: DiagramDSL = {
        version: '1.0',
        type: 'flowchart',
        title: 'CPU Scheduling Decision',
        nodes: [
          { id: 'start', label: 'Start', kind: 'start' },
          { id: 'check', label: 'Ready queue empty?', kind: 'decision' },
          { id: 'idle', label: 'CPU idle', kind: 'process' },
          { id: 'dispatch', label: 'Dispatch process', kind: 'process' },
          { id: 'end', label: 'End', kind: 'end' },
        ],
        connections: [
          { id: 'c1', from: 'start', to: 'check' },
          { id: 'c2', from: 'check', to: 'idle', label: 'Yes' },
          { id: 'c3', from: 'check', to: 'dispatch', label: 'No' },
          { id: 'c4', from: 'idle', to: 'end' },
          { id: 'c5', from: 'dispatch', to: 'end' },
        ],
        annotations: [],
      };

      const result = validateDiagram(diagram);
      expect(result.valid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    it('should fail if structure validation fails', () => {
      const diagram: DiagramDSL = {
        version: '1.0',
        type: 'flowchart',
        title: 'Test',
        nodes: [
          { id: 'start', label: 'Start', kind: 'start' },
          { id: 'end', label: 'End', kind: 'end' },
        ],
        connections: [
          { id: 'c1', from: 'start', to: 'nonexistent' },
        ],
      };

      const result = validateDiagram(diagram);
      expect(result.valid).toBe(false);
      expect(result.errors.some((e) => e.code === 'INVALID_NODE_REFERENCE')).toBe(true);
    });

    it('should fail if type-specific validation fails', () => {
      const diagram: DiagramDSL = {
        version: '1.0',
        type: 'flowchart',
        title: 'Test',
        nodes: [
          { id: 'process', label: 'Process', kind: 'process' },
        ],
        connections: [],
      };

      const result = validateDiagram(diagram);
      expect(result.valid).toBe(false);
      expect(result.errors.some((e) => e.code === 'MISSING_START_NODE')).toBe(true);
      expect(result.errors.some((e) => e.code === 'MISSING_END_NODE')).toBe(true);
    });
  });
});
