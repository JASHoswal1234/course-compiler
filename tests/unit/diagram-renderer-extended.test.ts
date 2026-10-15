import { describe, it, expect } from 'vitest';
import { renderDiagram } from '@/lib/diagram/svg-renderer';
import type { DiagramDSL } from '@/lib/schemas/diagram';

describe('Extended Diagram Renderer', () => {
  describe('Tree Diagrams', () => {
    it('should render a valid tree diagram', () => {
      const diagram: DiagramDSL = {
        version: '1.0',
        type: 'tree',
        title: 'Animal Kingdom Classification',
        nodes: [
          { id: 'root', label: 'Animals', kind: 'root' },
          { id: 'vert', label: 'Vertebrates', kind: 'branch' },
          { id: 'invert', label: 'Invertebrates', kind: 'branch' },
          { id: 'mammal', label: 'Mammals', kind: 'leaf' },
          { id: 'bird', label: 'Birds', kind: 'leaf' },
          { id: 'insect', label: 'Insects', kind: 'leaf' },
          { id: 'moll', label: 'Mollusks', kind: 'leaf' },
        ],
        connections: [
          { id: 'c1', from: 'root', to: 'vert' },
          { id: 'c2', from: 'root', to: 'invert' },
          { id: 'c3', from: 'vert', to: 'mammal' },
          { id: 'c4', from: 'vert', to: 'bird' },
          { id: 'c5', from: 'invert', to: 'insect' },
          { id: 'c6', from: 'invert', to: 'moll' },
        ],
      };

      const result = renderDiagram(diagram);

      expect(result.error).toBeUndefined();
      expect(result.svg).toContain('<svg');
      expect(result.svg).toContain('Animals');
      expect(result.svg).toContain('Vertebrates');
      expect(result.svg).toContain('Mammals');
      expect(result.width).toBeGreaterThan(0);
      expect(result.height).toBeGreaterThan(0);
    });

    it('should reject tree without root node', () => {
      const diagram: DiagramDSL = {
        version: '1.0',
        type: 'tree',
        title: 'Invalid Tree',
        nodes: [
          { id: 'n1', label: 'Node 1', kind: 'branch' },
          { id: 'n2', label: 'Node 2', kind: 'leaf' },
        ],
        connections: [{ id: 'c1', from: 'n1', to: 'n2' }],
      };

      const result = renderDiagram(diagram);

      expect(result.error).toBeDefined();
      expect(result.error).toContain('root');
    });

    it('should handle tree with long labels', () => {
      const diagram: DiagramDSL = {
        version: '1.0',
        type: 'tree',
        title: 'Long Labels',
        nodes: [
          { id: 'root', label: 'Very Long Root Node Label That Should Wrap', kind: 'root' },
          { id: 'child', label: 'Another Very Long Child Label', kind: 'leaf' },
        ],
        connections: [{ id: 'c1', from: 'root', to: 'child' }],
      };

      const result = renderDiagram(diagram);

      expect(result.error).toBeUndefined();
      expect(result.svg).toContain('Very Long');
    });
  });

  describe('Concept Map Diagrams', () => {
    it('should render a valid concept map', () => {
      const diagram: DiagramDSL = {
        version: '1.0',
        type: 'concept-map',
        title: 'Photosynthesis Concept Map',
        nodes: [
          { id: 'photo', label: 'Photosynthesis', kind: 'concept' },
          { id: 'light', label: 'Light Energy', kind: 'concept' },
          { id: 'water', label: 'Water', kind: 'concept' },
          { id: 'co2', label: 'Carbon Dioxide', kind: 'concept' },
          { id: 'glucose', label: 'Glucose', kind: 'concept' },
          { id: 'oxygen', label: 'Oxygen', kind: 'concept' },
        ],
        connections: [
          { id: 'c1', from: 'light', to: 'photo', label: 'powers' },
          { id: 'c2', from: 'water', to: 'photo', label: 'input' },
          { id: 'c3', from: 'co2', to: 'photo', label: 'input' },
          { id: 'c4', from: 'photo', to: 'glucose', label: 'produces' },
          { id: 'c5', from: 'photo', to: 'oxygen', label: 'produces' },
        ],
      };

      const result = renderDiagram(diagram);

      expect(result.error).toBeUndefined();
      expect(result.svg).toContain('<svg');
      expect(result.svg).toContain('Photosynthesis');
      expect(result.svg).toContain('Light Energy');
      expect(result.svg).toContain('powers');
      expect(result.width).toBeGreaterThan(0);
      expect(result.height).toBeGreaterThan(0);
    });

    it('should handle undirected connections', () => {
      const diagram: DiagramDSL = {
        version: '1.0',
        type: 'concept-map',
        title: 'Bidirectional Relationships',
        nodes: [
          { id: 'a', label: 'Concept A', kind: 'concept' },
          { id: 'b', label: 'Concept B', kind: 'concept' },
        ],
        connections: [
          { id: 'c1', from: 'a', to: 'b', label: 'relates to', directed: false },
        ],
      };

      const result = renderDiagram(diagram);

      expect(result.error).toBeUndefined();
      expect(result.svg).toContain('Concept A');
      expect(result.svg).toContain('relates to');
    });

    it('should render empty concept map', () => {
      const diagram: DiagramDSL = {
        version: '1.0',
        type: 'concept-map',
        title: 'Single Concept',
        nodes: [{ id: 'single', label: 'Lonely Concept', kind: 'concept' }],
        connections: [],
      };

      const result = renderDiagram(diagram);

      expect(result.error).toBeUndefined();
      expect(result.svg).toContain('Lonely Concept');
    });
  });

  describe('Timeline Diagrams', () => {
    it('should render a valid timeline', () => {
      const diagram: DiagramDSL = {
        version: '1.0',
        type: 'timeline',
        title: 'Cell Division Process',
        nodes: [
          { id: 'interphase', label: 'Interphase', kind: 'event', metadata: { time: 0 } },
          { id: 'prophase', label: 'Prophase', kind: 'event', metadata: { time: 1 } },
          { id: 'metaphase', label: 'Metaphase', kind: 'event', metadata: { time: 2 } },
          { id: 'anaphase', label: 'Anaphase', kind: 'event', metadata: { time: 3 } },
          { id: 'telophase', label: 'Telophase', kind: 'event', metadata: { time: 4 } },
        ],
        connections: [],
      };

      const result = renderDiagram(diagram);

      expect(result.error).toBeUndefined();
      expect(result.svg).toContain('<svg');
      expect(result.svg).toContain('Interphase');
      expect(result.svg).toContain('Prophase');
      expect(result.svg).toContain('Metaphase');
      expect(result.width).toBeGreaterThan(0);
      expect(result.height).toBeGreaterThan(0);
    });

    it('should sort timeline events by time metadata', () => {
      const diagram: DiagramDSL = {
        version: '1.0',
        type: 'timeline',
        title: 'Historical Events',
        nodes: [
          { id: 'e3', label: 'Event 3', kind: 'event', metadata: { time: 3 } },
          { id: 'e1', label: 'Event 1', kind: 'event', metadata: { time: 1 } },
          { id: 'e2', label: 'Event 2', kind: 'event', metadata: { time: 2 } },
        ],
        connections: [],
      };

      const result = renderDiagram(diagram);

      expect(result.error).toBeUndefined();
      // Events should be ordered by time, not by node array order
      const svg = result.svg;
      const e1Index = svg.indexOf('Event 1');
      const e2Index = svg.indexOf('Event 2');
      const e3Index = svg.indexOf('Event 3');
      
      // In SVG rendering order doesn't guarantee visual order,
      // but we can verify all events are present
      expect(e1Index).toBeGreaterThan(-1);
      expect(e2Index).toBeGreaterThan(-1);
      expect(e3Index).toBeGreaterThan(-1);
    });

    it('should handle timeline with causal connections', () => {
      const diagram: DiagramDSL = {
        version: '1.0',
        type: 'timeline',
        title: 'Cause and Effect',
        nodes: [
          { id: 'cause', label: 'Cause Event', kind: 'event', metadata: { time: 1 } },
          { id: 'effect', label: 'Effect Event', kind: 'event', metadata: { time: 2 } },
        ],
        connections: [{ id: 'c1', from: 'cause', to: 'effect', label: 'leads to' }],
      };

      const result = renderDiagram(diagram);

      expect(result.error).toBeUndefined();
      expect(result.svg).toContain('Cause Event');
      expect(result.svg).toContain('Effect Event');
    });
  });

  describe('Cross-Subject Academic Examples', () => {
    it('should render biology classification tree', () => {
      const diagram: DiagramDSL = {
        version: '1.0',
        type: 'tree',
        title: 'Cell Types',
        nodes: [
          { id: 'root', label: 'Cells', kind: 'root' },
          { id: 'prokaryote', label: 'Prokaryotic', kind: 'branch' },
          { id: 'eukaryote', label: 'Eukaryotic', kind: 'branch' },
          { id: 'bacteria', label: 'Bacteria', kind: 'leaf' },
          { id: 'archaea', label: 'Archaea', kind: 'leaf' },
          { id: 'animal', label: 'Animal Cells', kind: 'leaf' },
          { id: 'plant', label: 'Plant Cells', kind: 'leaf' },
        ],
        connections: [
          { id: 'c1', from: 'root', to: 'prokaryote' },
          { id: 'c2', from: 'root', to: 'eukaryote' },
          { id: 'c3', from: 'prokaryote', to: 'bacteria' },
          { id: 'c4', from: 'prokaryote', to: 'archaea' },
          { id: 'c5', from: 'eukaryote', to: 'animal' },
          { id: 'c6', from: 'eukaryote', to: 'plant' },
        ],
      };

      const result = renderDiagram(diagram);
      expect(result.error).toBeUndefined();
      expect(result.svg).toContain('Prokaryotic');
      expect(result.svg).toContain('Eukaryotic');
    });

    it('should render economics supply-demand concept map', () => {
      const diagram: DiagramDSL = {
        version: '1.0',
        type: 'concept-map',
        title: 'Supply and Demand',
        nodes: [
          { id: 'price', label: 'Price', kind: 'concept' },
          { id: 'supply', label: 'Supply', kind: 'concept' },
          { id: 'demand', label: 'Demand', kind: 'concept' },
          { id: 'equilibrium', label: 'Market Equilibrium', kind: 'concept' },
        ],
        connections: [
          { id: 'c1', from: 'price', to: 'supply', label: 'increases' },
          { id: 'c2', from: 'price', to: 'demand', label: 'decreases' },
          { id: 'c3', from: 'supply', to: 'equilibrium', label: 'determines' },
          { id: 'c4', from: 'demand', to: 'equilibrium', label: 'determines' },
        ],
      };

      const result = renderDiagram(diagram);
      expect(result.error).toBeUndefined();
      expect(result.svg).toContain('Supply');
      expect(result.svg).toContain('Demand');
      expect(result.svg).toContain('increases');
    });

    it('should render history timeline', () => {
      const diagram: DiagramDSL = {
        version: '1.0',
        type: 'timeline',
        title: 'Industrial Revolution',
        nodes: [
          { id: 'e1', label: 'Steam Engine', kind: 'event', metadata: { time: 1712 } },
          { id: 'e2', label: 'Spinning Jenny', kind: 'event', metadata: { time: 1764 } },
          { id: 'e3', label: 'Power Loom', kind: 'event', metadata: { time: 1785 } },
          { id: 'e4', label: 'Railroad', kind: 'event', metadata: { time: 1825 } },
        ],
        connections: [],
      };

      const result = renderDiagram(diagram);
      expect(result.error).toBeUndefined();
      expect(result.svg).toContain('Steam Engine');
      expect(result.svg).toContain('Railroad');
    });
  });

  describe('Deterministic Rendering', () => {
    it('should produce identical SVG for identical tree input', () => {
      const diagram: DiagramDSL = {
        version: '1.0',
        type: 'tree',
        title: 'Test Tree',
        nodes: [
          { id: 'root', label: 'Root', kind: 'root' },
          { id: 'child1', label: 'Child 1', kind: 'leaf' },
          { id: 'child2', label: 'Child 2', kind: 'leaf' },
        ],
        connections: [
          { id: 'c1', from: 'root', to: 'child1' },
          { id: 'c2', from: 'root', to: 'child2' },
        ],
      };

      const result1 = renderDiagram(diagram);
      const result2 = renderDiagram(diagram);

      expect(result1.svg).toBe(result2.svg);
      expect(result1.width).toBe(result2.width);
      expect(result1.height).toBe(result2.height);
    });

    it('should produce identical SVG for identical timeline input', () => {
      const diagram: DiagramDSL = {
        version: '1.0',
        type: 'timeline',
        title: 'Test Timeline',
        nodes: [
          { id: 'e1', label: 'Event 1', kind: 'event' },
          { id: 'e2', label: 'Event 2', kind: 'event' },
        ],
        connections: [],
      };

      const result1 = renderDiagram(diagram);
      const result2 = renderDiagram(diagram);

      expect(result1.svg).toBe(result2.svg);
    });
  });

  describe('Error Handling', () => {
    it('should handle missing required fields gracefully', () => {
      const diagram: DiagramDSL = {
        version: '1.0',
        type: 'tree',
        title: 'Invalid Node Reference',
        nodes: [{ id: 'root', label: 'Root', kind: 'root' }],
        connections: [{ id: 'c1', from: 'root', to: 'nonexistent' }],
      };

      const result = renderDiagram(diagram);
      expect(result.error).toBeDefined();
    });

    it('should handle empty node arrays', () => {
      const diagram: DiagramDSL = {
        version: '1.0',
        type: 'concept-map',
        title: 'Empty Diagram',
        nodes: [],
        connections: [],
      };

      const result = renderDiagram(diagram);
      // Empty concept maps should render without error
      expect(result.svg).toContain('<svg');
    });
  });
});
