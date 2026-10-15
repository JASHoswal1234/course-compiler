import { describe, it, expect } from 'vitest';
import { renderDiagram } from '@/lib/diagram/svg-renderer';
import type { DiagramDSL } from '@/lib/schemas/diagram';

describe('SVG Diagram Renderer', () => {
  describe('Flowchart Rendering', () => {
    it('should render a valid flowchart diagram', () => {
      const diagram: DiagramDSL = {
        version: '1.0',
        type: 'flowchart',
        title: 'Simple Process',
        nodes: [
          { id: 'start', label: 'Start', kind: 'start' },
          { id: 'process', label: 'Process Data', kind: 'process' },
          { id: 'end', label: 'End', kind: 'end' },
        ],
        connections: [
          { id: 'c1', from: 'start', to: 'process' },
          { id: 'c2', from: 'process', to: 'end' },
        ],
      };

      const result = renderDiagram(diagram);

      expect(result.error).toBeUndefined();
      expect(result.svg).toContain('<svg');
      expect(result.svg).toContain('</svg>');
      expect(result.svg).toContain('Start');
      expect(result.svg).toContain('Process Data');
      expect(result.svg).toContain('End');
      expect(result.width).toBeGreaterThan(0);
      expect(result.height).toBeGreaterThan(0);
    });

    it('should render flowchart with decision node', () => {
      const diagram: DiagramDSL = {
        version: '1.0',
        type: 'flowchart',
        title: 'Decision Flow',
        nodes: [
          { id: 'start', label: 'Start', kind: 'start' },
          { id: 'decision', label: 'Valid?', kind: 'decision' },
          { id: 'yes', label: 'Success', kind: 'process' },
          { id: 'no', label: 'Error', kind: 'process' },
          { id: 'end', label: 'End', kind: 'end' },
        ],
        connections: [
          { id: 'c1', from: 'start', to: 'decision' },
          { id: 'c2', from: 'decision', to: 'yes', label: 'Yes' },
          { id: 'c3', from: 'decision', to: 'no', label: 'No' },
          { id: 'c4', from: 'yes', to: 'end' },
          { id: 'c5', from: 'no', to: 'end' },
        ],
      };

      const result = renderDiagram(diagram);

      expect(result.error).toBeUndefined();
      expect(result.svg).toContain('polygon'); // Decision node uses diamond
      expect(result.svg).toContain('Valid?');
      expect(result.svg).toContain('Yes');
      expect(result.svg).toContain('No');
    });

    it('should render flowchart with annotation', () => {
      const diagram: DiagramDSL = {
        version: '1.0',
        type: 'flowchart',
        title: 'Annotated Flow',
        nodes: [
          { id: 'start', label: 'Start', kind: 'start' },
          { id: 'end', label: 'End', kind: 'end' },
        ],
        connections: [
          { id: 'c1', from: 'start', to: 'end' },
        ],
        annotations: [
          {
            id: 'a1',
            content: 'Important note',
            targetNodeIds: ['start'],
          },
        ],
      };

      const result = renderDiagram(diagram);

      expect(result.error).toBeUndefined();
      expect(result.svg).toContain('Important note');
    });

    it('should produce deterministic output for same input', () => {
      const diagram: DiagramDSL = {
        version: '1.0',
        type: 'flowchart',
        title: 'Test',
        nodes: [
          { id: 'start', label: 'Start', kind: 'start' },
          { id: 'end', label: 'End', kind: 'end' },
        ],
        connections: [
          { id: 'c1', from: 'start', to: 'end' },
        ],
      };

      const result1 = renderDiagram(diagram);
      const result2 = renderDiagram(diagram);

      expect(result1.svg).toBe(result2.svg);
      expect(result1.width).toBe(result2.width);
      expect(result1.height).toBe(result2.height);
    });
  });

  describe('State Machine Rendering', () => {
    it('should render a valid state machine diagram', () => {
      const diagram: DiagramDSL = {
        version: '1.0',
        type: 'state-machine',
        title: 'Process States',
        nodes: [
          { id: 'new', label: 'New', kind: 'initial' },
          { id: 'running', label: 'Running', kind: 'state' },
          { id: 'terminated', label: 'Terminated', kind: 'final' },
        ],
        connections: [
          { id: 'c1', from: 'new', to: 'running', label: 'start' },
          { id: 'c2', from: 'running', to: 'terminated', label: 'exit' },
        ],
      };

      const result = renderDiagram(diagram);

      expect(result.error).toBeUndefined();
      expect(result.svg).toContain('<svg');
      expect(result.svg).toContain('circle'); // State nodes use circles
      expect(result.svg).toContain('New');
      expect(result.svg).toContain('Running');
      expect(result.svg).toContain('Terminated');
      expect(result.svg).toContain('start');
      expect(result.svg).toContain('exit');
    });

    it('should render state machine with self-loop', () => {
      const diagram: DiagramDSL = {
        version: '1.0',
        type: 'state-machine',
        title: 'Self Loop',
        nodes: [
          { id: 'init', label: 'Initial', kind: 'initial' },
          { id: 'active', label: 'Active', kind: 'state' },
        ],
        connections: [
          { id: 'c1', from: 'init', to: 'active', label: 'activate' },
          { id: 'c2', from: 'active', to: 'active', label: 'retry' },
        ],
      };

      const result = renderDiagram(diagram);

      expect(result.error).toBeUndefined();
      expect(result.svg).toContain('path'); // Self-loop uses path
      expect(result.svg).toContain('retry');
    });

    it('should produce deterministic output for state machines', () => {
      const diagram: DiagramDSL = {
        version: '1.0',
        type: 'state-machine',
        title: 'Test',
        nodes: [
          { id: 'init', label: 'Initial', kind: 'initial' },
          { id: 'final', label: 'Final', kind: 'final' },
        ],
        connections: [
          { id: 'c1', from: 'init', to: 'final', label: 'done' },
        ],
      };

      const result1 = renderDiagram(diagram);
      const result2 = renderDiagram(diagram);

      expect(result1.svg).toBe(result2.svg);
    });
  });

  describe('Architecture Diagram Rendering', () => {
    it('should render a valid architecture diagram', () => {
      const diagram: DiagramDSL = {
        version: '1.0',
        type: 'architecture',
        title: 'System Architecture',
        nodes: [
          { id: 'ui', label: 'User Interface', kind: 'layer' },
          { id: 'api', label: 'API Server', kind: 'component' },
          { id: 'db', label: 'Database', kind: 'database' },
        ],
        connections: [
          { id: 'c1', from: 'ui', to: 'api', relationship: 'calls' },
          { id: 'c2', from: 'api', to: 'db', relationship: 'depends-on' },
        ],
      };

      const result = renderDiagram(diagram);

      expect(result.error).toBeUndefined();
      expect(result.svg).toContain('<svg');
      expect(result.svg).toContain('rect'); // Architecture nodes use rectangles
      expect(result.svg).toContain('User Interface');
      expect(result.svg).toContain('API Server');
      expect(result.svg).toContain('Database');
    });

    it('should use different colors for different node kinds', () => {
      const diagram: DiagramDSL = {
        version: '1.0',
        type: 'architecture',
        title: 'Layered Architecture',
        nodes: [
          { id: 'layer1', label: 'Layer', kind: 'layer' },
          { id: 'comp1', label: 'Component', kind: 'component' },
          { id: 'svc1', label: 'Service', kind: 'service' },
          { id: 'db1', label: 'DB', kind: 'database' },
          { id: 'ext1', label: 'External', kind: 'external' },
        ],
        connections: [],
      };

      const result = renderDiagram(diagram);

      expect(result.error).toBeUndefined();
      // Check that different fill colors are used
      expect(result.svg).toContain('#ede9fe'); // layer
      expect(result.svg).toContain('#dbeafe'); // component
      expect(result.svg).toContain('#d1fae5'); // service
      expect(result.svg).toContain('#fef3c7'); // database
      expect(result.svg).toContain('#fee2e2'); // external
    });

    it('should produce deterministic output for architecture diagrams', () => {
      const diagram: DiagramDSL = {
        version: '1.0',
        type: 'architecture',
        title: 'Test',
        nodes: [
          { id: 'n1', label: 'Node 1', kind: 'component' },
          { id: 'n2', label: 'Node 2', kind: 'component' },
        ],
        connections: [
          { id: 'c1', from: 'n1', to: 'n2' },
        ],
      };

      const result1 = renderDiagram(diagram);
      const result2 = renderDiagram(diagram);

      expect(result1.svg).toBe(result2.svg);
    });
  });

  describe('Error Handling', () => {
    it('should return error for invalid diagram structure', () => {
      const diagram: DiagramDSL = {
        version: '1.0',
        type: 'flowchart',
        title: 'Invalid',
        nodes: [
          { id: 'process', label: 'Process', kind: 'process' },
        ],
        connections: [],
      };

      const result = renderDiagram(diagram);

      expect(result.error).toBeDefined();
      expect(result.error).toContain('validation failed');
      expect(result.svg).toBe('');
    });

    it('should return error for unsupported diagram type', () => {
      const diagram: DiagramDSL = {
        version: '1.0',
        type: 'sequence', // Not yet implemented
        title: 'Sequence',
        nodes: [],
        connections: [],
      };

      const result = renderDiagram(diagram);

      expect(result.error).toBeDefined();
      expect(result.error).toContain('not yet implemented');
      expect(result.svg).toBe('');
    });

    it('should handle missing node references in connections', () => {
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
          { id: 'c2', from: 'start', to: 'end' },
        ],
      };

      const result = renderDiagram(diagram);

      expect(result.error).toBeDefined();
      expect(result.error).toContain('non-existent node');
    });

    it('should escape XML special characters in labels', () => {
      const diagram: DiagramDSL = {
        version: '1.0',
        type: 'flowchart',
        title: 'XML Test',
        nodes: [
          { id: 'start', label: 'Start <test>', kind: 'start' },
          { id: 'end', label: 'End & "done"', kind: 'end' },
        ],
        connections: [
          { id: 'c1', from: 'start', to: 'end', label: 'a > b && c < d' },
        ],
      };

      const result = renderDiagram(diagram);

      expect(result.error).toBeUndefined();
      expect(result.svg).toContain('&lt;test&gt;');
      expect(result.svg).toContain('&amp;');
      expect(result.svg).toContain('&quot;');
      expect(result.svg).not.toContain('<test>'); // Should be escaped
    });
  });

  describe('Unsupported Diagram Types', () => {
    const unsupportedTypes: Array<DiagramDSL['type']> = [
      'graph',
      'gantt',
      'sequence',
      'memory-layout',
      'resource-allocation',
    ];

    unsupportedTypes.forEach((type) => {
      it(`should return error for unsupported type: ${type}`, () => {
        const diagram: DiagramDSL = {
          version: '1.0',
          type,
          title: 'Test',
          nodes: [],
          connections: [],
        };

        const result = renderDiagram(diagram);

        expect(result.error).toBeDefined();
        expect(result.error).toContain('not yet implemented');
        expect(result.svg).toBe('');
      });
    });

    it('should return validation error for tree with no root', () => {
      const diagram: DiagramDSL = {
        version: '1.0',
        type: 'tree',
        title: 'Invalid Tree',
        nodes: [],
        connections: [],
      };

      const result = renderDiagram(diagram);

      expect(result.error).toBeDefined();
      expect(result.error).toContain('validation failed');
      expect(result.svg).toBe('');
    });
  });
});
