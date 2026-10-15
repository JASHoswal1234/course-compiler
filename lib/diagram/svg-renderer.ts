import type { DiagramDSL, Node, Connection } from '@/lib/schemas/diagram';
import { validateDiagram } from '@/lib/schemas/diagram';

/**
 * SVG Renderer for Academic Diagrams
 * Deterministic SVG generation from validated diagram DSL
 * 
 * Currently supports:
 * - Flowcharts
 * - State machines (process-state diagrams)
 * - Architecture diagrams
 */

export interface RenderOptions {
  width?: number;
  height?: number;
  padding?: number;
}

export interface RenderResult {
  svg: string;
  width: number;
  height: number;
  error?: string;
}

// Node dimensions
const NODE_WIDTH = 120;
const NODE_HEIGHT = 60;
const NODE_PADDING = 80;

// Layout constants
const HORIZONTAL_SPACING = 200;
const VERTICAL_SPACING = 120;

/**
 * Render a diagram DSL to SVG
 */
export function renderDiagram(
  dsl: DiagramDSL,
  options: RenderOptions = {}
): RenderResult {
  // Validate diagram before rendering
  const validation = validateDiagram(dsl);
  if (!validation.valid) {
    const errorMessages = validation.errors.map((e) => e.message).join('; ');
    return {
      svg: '',
      width: 0,
      height: 0,
      error: `Diagram validation failed: ${errorMessages}`,
    };
  }

  // Route to appropriate renderer
  try {
    switch (dsl.type) {
      case 'flowchart':
        return renderFlowchart(dsl, options);
      case 'state-machine':
        return renderStateMachine(dsl, options);
      case 'architecture':
        return renderArchitecture(dsl, options);
      case 'tree':
        return renderTree(dsl, options);
      case 'concept-map':
        return renderConceptMap(dsl, options);
      case 'timeline':
        return renderTimeline(dsl, options);
      default:
        return {
          svg: '',
          width: 0,
          height: 0,
          error: `Rendering not yet implemented for diagram type: ${dsl.type}`,
        };
    }
  } catch (error) {
    return {
      svg: '',
      width: 0,
      height: 0,
      error: error instanceof Error ? error.message : 'Unknown rendering error',
    };
  }
}

/**
 * Render flowchart diagram
 */
function renderFlowchart(dsl: DiagramDSL, options: RenderOptions): RenderResult {
  const padding = options.padding || 40;

  // Simple top-to-bottom layout
  const nodePositions = calculateFlowchartLayout(dsl);

  // Calculate SVG dimensions
  const positions = Object.values(nodePositions);
  const maxX = Math.max(...positions.map((p) => p.x));
  const maxY = Math.max(...positions.map((p) => p.y));
  const width = maxX + NODE_WIDTH + padding * 2;
  const height = maxY + NODE_HEIGHT + padding * 2;

  // Generate SVG
  const elements: string[] = [];

  // Render connections first (so they appear below nodes)
  for (const conn of dsl.connections) {
    const fromPos = nodePositions[conn.from];
    const toPos = nodePositions[conn.to];

    if (!fromPos || !toPos) {
      continue; // Skip if nodes not found
    }

    const fromX = fromPos.x + NODE_WIDTH / 2;
    const fromY = fromPos.y + NODE_HEIGHT;
    const toX = toPos.x + NODE_WIDTH / 2;
    const toY = toPos.y;

    // Draw arrow
    elements.push(renderArrow(fromX, fromY, toX, toY, conn.label));
  }

  // Render nodes
  for (const node of dsl.nodes) {
    const pos = nodePositions[node.id];
    if (!pos) continue;

    elements.push(renderFlowchartNode(node, pos.x, pos.y));
  }

  // Render annotations
  if (dsl.annotations && dsl.annotations.length > 0) {
    for (const annotation of dsl.annotations) {
      elements.push(renderAnnotation(annotation, nodePositions, width, height));
    }
  }

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
  <rect width="${width}" height="${height}" fill="#ffffff"/>
  ${elements.join('\n  ')}
</svg>`;

  return { svg, width, height };
}

/**
 * Calculate flowchart node positions (simple top-to-bottom layout)
 */
function calculateFlowchartLayout(dsl: DiagramDSL): Record<string, { x: number; y: number }> {
  const positions: Record<string, { x: number; y: number }> = {};
  const padding = 40;

  // Find start node
  const startNode = dsl.nodes.find((n) => n.kind === 'start');
  if (!startNode) {
    // Fallback: just stack nodes vertically
    dsl.nodes.forEach((node, index) => {
      positions[node.id] = {
        x: padding + HORIZONTAL_SPACING,
        y: padding + index * VERTICAL_SPACING,
      };
    });
    return positions;
  }

  // Simple breadth-first layout
  const visited = new Set<string>();
  const queue: Array<{ id: string; level: number; column: number }> = [];
  const levelColumns: Record<number, number> = {};

  queue.push({ id: startNode.id, level: 0, column: 0 });
  visited.add(startNode.id);
  levelColumns[0] = 1;

  while (queue.length > 0) {
    const { id, level, column } = queue.shift()!;

    positions[id] = {
      x: padding + column * HORIZONTAL_SPACING,
      y: padding + level * VERTICAL_SPACING,
    };

    // Find outgoing connections
    const outgoing = dsl.connections.filter((c) => c.from === id);
    let nextColumn = levelColumns[level + 1] || 0;

    for (const conn of outgoing) {
      if (!visited.has(conn.to)) {
        visited.add(conn.to);
        queue.push({ id: conn.to, level: level + 1, column: nextColumn });
        nextColumn++;
      }
    }

    levelColumns[level + 1] = nextColumn;
  }

  // Handle any unvisited nodes
  let fallbackY = padding + (Object.keys(levelColumns).length) * VERTICAL_SPACING;
  for (const node of dsl.nodes) {
    if (!visited.has(node.id)) {
      positions[node.id] = {
        x: padding,
        y: fallbackY,
      };
      fallbackY += VERTICAL_SPACING;
    }
  }

  return positions;
}

/**
 * Render flowchart node
 */
function renderFlowchartNode(node: Node, x: number, y: number): string {
  const { kind, label } = node;

  let shape = '';

  switch (kind) {
    case 'start':
    case 'end':
      // Rounded rectangle
      shape = `<rect x="${x}" y="${y}" width="${NODE_WIDTH}" height="${NODE_HEIGHT}" rx="30" ry="30" fill="#e0f2fe" stroke="#0284c7" stroke-width="2"/>`;
      break;
    case 'decision':
      // Diamond
      const cx = x + NODE_WIDTH / 2;
      const cy = y + NODE_HEIGHT / 2;
      shape = `<polygon points="${cx},${y} ${x + NODE_WIDTH},${cy} ${cx},${y + NODE_HEIGHT} ${x},${cy}" fill="#fef3c7" stroke="#f59e0b" stroke-width="2"/>`;
      break;
    case 'process':
    default:
      // Rectangle
      shape = `<rect x="${x}" y="${y}" width="${NODE_WIDTH}" height="${NODE_HEIGHT}" rx="4" ry="4" fill="#f0f9ff" stroke="#0369a1" stroke-width="2"/>`;
  }

  // Add label
  const textX = x + NODE_WIDTH / 2;
  const textY = y + NODE_HEIGHT / 2;
  const text = `<text x="${textX}" y="${textY}" text-anchor="middle" dominant-baseline="middle" font-family="system-ui, sans-serif" font-size="14" fill="#1e293b">${escapeXml(label)}</text>`;

  return shape + '\n  ' + text;
}

/**
 * Render state machine diagram
 */
function renderStateMachine(dsl: DiagramDSL, options: RenderOptions): RenderResult {
  const padding = options.padding || 40;

  // Simple circular layout for state machine
  const nodePositions = calculateStateMachineLayout(dsl);

  // Calculate SVG dimensions
  const positions = Object.values(nodePositions);
  const maxX = Math.max(...positions.map((p) => p.x));
  const maxY = Math.max(...positions.map((p) => p.y));
  const width = maxX + NODE_WIDTH + padding * 2;
  const height = maxY + NODE_HEIGHT + padding * 2;

  const elements: string[] = [];

  // Render connections
  for (const conn of dsl.connections) {
    const fromPos = nodePositions[conn.from];
    const toPos = nodePositions[conn.to];

    if (!fromPos || !toPos) continue;

    const fromX = fromPos.x + NODE_WIDTH / 2;
    const fromY = fromPos.y + NODE_HEIGHT / 2;
    const toX = toPos.x + NODE_WIDTH / 2;
    const toY = toPos.y + NODE_HEIGHT / 2;

    // Check for self-loop
    if (conn.from === conn.to) {
      elements.push(renderSelfLoop(fromX, fromY, conn.label));
    } else {
      elements.push(renderArrow(fromX, fromY, toX, toY, conn.label));
    }
  }

  // Render nodes
  for (const node of dsl.nodes) {
    const pos = nodePositions[node.id];
    if (!pos) continue;

    elements.push(renderStateMachineNode(node, pos.x, pos.y));
  }

  // Render annotations
  if (dsl.annotations && dsl.annotations.length > 0) {
    for (const annotation of dsl.annotations) {
      elements.push(renderAnnotation(annotation, nodePositions, width, height));
    }
  }

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
  <rect width="${width}" height="${height}" fill="#ffffff"/>
  ${elements.join('\n  ')}
</svg>`;

  return { svg, width, height };
}

/**
 * Calculate state machine layout (circular/flow-based)
 */
function calculateStateMachineLayout(dsl: DiagramDSL): Record<string, { x: number; y: number }> {
  const positions: Record<string, { x: number; y: number }> = {};
  const padding = 40;

  // Find initial state
  const initialNode = dsl.nodes.find((n) => n.kind === 'initial');
  if (!initialNode) {
    // Fallback: horizontal layout
    dsl.nodes.forEach((node, index) => {
      positions[node.id] = {
        x: padding + index * HORIZONTAL_SPACING,
        y: padding + VERTICAL_SPACING,
      };
    });
    return positions;
  }

  // Simple left-to-right flow layout
  const visited = new Set<string>();
  const queue: Array<{ id: string; column: number; row: number }> = [];
  const columnRows: Record<number, number> = {};

  queue.push({ id: initialNode.id, column: 0, row: 0 });
  visited.add(initialNode.id);
  columnRows[0] = 1;

  while (queue.length > 0) {
    const { id, column, row } = queue.shift()!;

    positions[id] = {
      x: padding + column * HORIZONTAL_SPACING,
      y: padding + row * VERTICAL_SPACING,
    };

    // Find outgoing connections
    const outgoing = dsl.connections.filter((c) => c.from === id && c.to !== id);
    let nextRow = columnRows[column + 1] || 0;

    for (const conn of outgoing) {
      if (!visited.has(conn.to)) {
        visited.add(conn.to);
        queue.push({ id: conn.to, column: column + 1, row: nextRow });
        nextRow++;
      }
    }

    columnRows[column + 1] = nextRow;
  }

  // Handle unvisited nodes
  let fallbackX = padding + (Object.keys(columnRows).length) * HORIZONTAL_SPACING;
  let fallbackY = padding;
  for (const node of dsl.nodes) {
    if (!visited.has(node.id)) {
      positions[node.id] = { x: fallbackX, y: fallbackY };
      fallbackY += VERTICAL_SPACING;
    }
  }

  return positions;
}

/**
 * Render state machine node
 */
function renderStateMachineNode(node: Node, x: number, y: number): string {
  const { kind, label } = node;
  const cx = x + NODE_WIDTH / 2;
  const cy = y + NODE_HEIGHT / 2;
  const radius = 40;

  let shape = '';

  if (kind === 'initial') {
    // Filled circle for initial state
    shape = `<circle cx="${cx}" cy="${cy}" r="${radius}" fill="#dbeafe" stroke="#2563eb" stroke-width="3"/>`;
  } else if (kind === 'final') {
    // Double circle for final state
    shape = `<circle cx="${cx}" cy="${cy}" r="${radius}" fill="#fef2f2" stroke="#dc2626" stroke-width="2"/>
  <circle cx="${cx}" cy="${cy}" r="${radius - 6}" fill="none" stroke="#dc2626" stroke-width="2"/>`;
  } else {
    // Regular circle for normal state
    shape = `<circle cx="${cx}" cy="${cy}" r="${radius}" fill="#f0fdf4" stroke="#16a34a" stroke-width="2"/>`;
  }

  // Add label
  const text = `<text x="${cx}" y="${cy}" text-anchor="middle" dominant-baseline="middle" font-family="system-ui, sans-serif" font-size="13" fill="#1e293b">${escapeXml(label)}</text>`;

  return shape + '\n  ' + text;
}

/**
 * Render architecture diagram
 */
function renderArchitecture(dsl: DiagramDSL, options: RenderOptions): RenderResult {
  const padding = options.padding || 40;

  // Layer-based vertical layout
  const nodePositions = calculateArchitectureLayout(dsl);

  // Calculate SVG dimensions
  const positions = Object.values(nodePositions);
  const maxX = Math.max(...positions.map((p) => p.x));
  const maxY = Math.max(...positions.map((p) => p.y));
  const width = maxX + NODE_WIDTH * 1.5 + padding * 2;
  const height = maxY + NODE_HEIGHT * 1.5 + padding * 2;

  const elements: string[] = [];

  // Render connections
  for (const conn of dsl.connections) {
    const fromPos = nodePositions[conn.from];
    const toPos = nodePositions[conn.to];

    if (!fromPos || !toPos) continue;

    const fromX = fromPos.x + NODE_WIDTH * 1.5 / 2;
    const fromY = fromPos.y + NODE_HEIGHT * 1.5 / 2;
    const toX = toPos.x + NODE_WIDTH * 1.5 / 2;
    const toY = toPos.y + NODE_HEIGHT * 1.5 / 2;

    elements.push(renderArchitectureConnection(fromX, fromY, toX, toY, conn.label, conn.relationship));
  }

  // Render nodes
  for (const node of dsl.nodes) {
    const pos = nodePositions[node.id];
    if (!pos) continue;

    elements.push(renderArchitectureNode(node, pos.x, pos.y));
  }

  // Render annotations
  if (dsl.annotations && dsl.annotations.length > 0) {
    for (const annotation of dsl.annotations) {
      elements.push(renderAnnotation(annotation, nodePositions, width, height));
    }
  }

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
  <rect width="${width}" height="${height}" fill="#ffffff"/>
  ${elements.join('\n  ')}
</svg>`;

  return { svg, width, height };
}

/**
 * Calculate architecture layout (layer-based)
 */
function calculateArchitectureLayout(dsl: DiagramDSL): Record<string, { x: number; y: number }> {
  const positions: Record<string, { x: number; y: number }> = {};
  const padding = 40;

  // Group nodes by kind (layer)
  const layers = new Map<string, Node[]>();
  for (const node of dsl.nodes) {
    const kind = node.kind || 'component';
    if (!layers.has(kind)) {
      layers.set(kind, []);
    }
    layers.get(kind)!.push(node);
  }

  // Position layers vertically, nodes horizontally within layer
  let currentY = padding;
  for (const [kind, nodes] of layers) {
    const layerWidth = nodes.length * HORIZONTAL_SPACING;
    let currentX = padding;

    for (const node of nodes) {
      positions[node.id] = { x: currentX, y: currentY };
      currentX += HORIZONTAL_SPACING;
    }

    currentY += VERTICAL_SPACING * 1.5;
  }

  return positions;
}

/**
 * Render architecture node
 */
function renderArchitectureNode(node: Node, x: number, y: number): string {
  const { kind, label } = node;
  const width = NODE_WIDTH * 1.5;
  const height = NODE_HEIGHT * 1.5;

  let fill = '#f8fafc';
  let stroke = '#64748b';

  switch (kind) {
    case 'layer':
      fill = '#ede9fe';
      stroke = '#7c3aed';
      break;
    case 'component':
      fill = '#dbeafe';
      stroke = '#2563eb';
      break;
    case 'service':
      fill = '#d1fae5';
      stroke = '#10b981';
      break;
    case 'database':
      fill = '#fef3c7';
      stroke = '#f59e0b';
      break;
    case 'external':
      fill = '#fee2e2';
      stroke = '#ef4444';
      break;
  }

  const rect = `<rect x="${x}" y="${y}" width="${width}" height="${height}" rx="6" ry="6" fill="${fill}" stroke="${stroke}" stroke-width="2"/>`;
  const text = `<text x="${x + width / 2}" y="${y + height / 2}" text-anchor="middle" dominant-baseline="middle" font-family="system-ui, sans-serif" font-size="13" fill="#1e293b">${escapeXml(label)}</text>`;

  return rect + '\n  ' + text;
}

/**
 * Render arrow between nodes
 */
function renderArrow(fromX: number, fromY: number, toX: number, toY: number, label?: string): string {
  const dx = toX - fromX;
  const dy = toY - fromY;
  const angle = Math.atan2(dy, dx);
  const length = Math.sqrt(dx * dx + dy * dy);

  // Shorten line to account for node size
  const startOffset = 30;
  const endOffset = 40;
  const x1 = fromX + Math.cos(angle) * startOffset;
  const y1 = fromY + Math.sin(angle) * startOffset;
  const x2 = fromX + Math.cos(angle) * (length - endOffset);
  const y2 = fromY + Math.sin(angle) * (length - endOffset);

  // Arrow head
  const arrowSize = 8;
  const arrowAngle = Math.PI / 6;
  const ax1 = x2 - arrowSize * Math.cos(angle - arrowAngle);
  const ay1 = y2 - arrowSize * Math.sin(angle - arrowAngle);
  const ax2 = x2 - arrowSize * Math.cos(angle + arrowAngle);
  const ay2 = y2 - arrowSize * Math.sin(angle + arrowAngle);

  let elements = `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#475569" stroke-width="2" marker-end="url(#arrowhead)"/>
  <polygon points="${x2},${y2} ${ax1},${ay1} ${ax2},${ay2}" fill="#475569"/>`;

  // Add label if present
  if (label) {
    const midX = (x1 + x2) / 2;
    const midY = (y1 + y2) / 2;
    elements += `\n  <text x="${midX}" y="${midY - 8}" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11" fill="#475569">${escapeXml(label)}</text>`;
  }

  return elements;
}

/**
 * Render self-loop for state machine
 */
function renderSelfLoop(x: number, y: number, label?: string): string {
  const radius = 25;
  const loopX = x + 50;
  const loopY = y - 30;

  let elements = `<path d="M ${x} ${y - 10} Q ${loopX} ${loopY} ${x + 10} ${y}" stroke="#475569" stroke-width="2" fill="none" marker-end="url(#arrowhead)"/>`;

  if (label) {
    elements += `\n  <text x="${loopX}" y="${loopY - 5}" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11" fill="#475569">${escapeXml(label)}</text>`;
  }

  return elements;
}

/**
 * Render architecture connection
 */
function renderArchitectureConnection(
  fromX: number,
  fromY: number,
  toX: number,
  toY: number,
  label?: string,
  relationship?: string
): string {
  // Use dashed line for certain relationships
  const isDashed = relationship === 'depends-on';
  const strokeDasharray = isDashed ? 'stroke-dasharray="5,5"' : '';

  const dx = toX - fromX;
  const dy = toY - fromY;
  const angle = Math.atan2(dy, dx);
  const length = Math.sqrt(dx * dx + dy * dy);

  const startOffset = 40;
  const endOffset = 50;
  const x1 = fromX + Math.cos(angle) * startOffset;
  const y1 = fromY + Math.sin(angle) * startOffset;
  const x2 = fromX + Math.cos(angle) * (length - endOffset);
  const y2 = fromY + Math.sin(angle) * (length - endOffset);

  const arrowSize = 8;
  const arrowAngle = Math.PI / 6;
  const ax1 = x2 - arrowSize * Math.cos(angle - arrowAngle);
  const ay1 = y2 - arrowSize * Math.sin(angle - arrowAngle);
  const ax2 = x2 - arrowSize * Math.cos(angle + arrowAngle);
  const ay2 = y2 - arrowSize * Math.sin(angle + arrowAngle);

  let elements = `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#64748b" stroke-width="2" ${strokeDasharray}/>
  <polygon points="${x2},${y2} ${ax1},${ay1} ${ax2},${ay2}" fill="#64748b"/>`;

  if (label) {
    const midX = (x1 + x2) / 2;
    const midY = (y1 + y2) / 2;
    elements += `\n  <text x="${midX}" y="${midY - 8}" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11" fill="#64748b">${escapeXml(label)}</text>`;
  }

  return elements;
}

/**
 * Render annotation
 */
function renderAnnotation(
  annotation: any,
  nodePositions: Record<string, { x: number; y: number }>,
  width: number,
  height: number
): string {
  let x = width / 2;
  let y = 20;

  // Position based on first target node if available
  if (annotation.targetNodeIds && annotation.targetNodeIds.length > 0) {
    const targetPos = nodePositions[annotation.targetNodeIds[0]];
    if (targetPos) {
      x = targetPos.x + NODE_WIDTH / 2;
      y = targetPos.y - 40;
    }
  }

  // Position adjustment based on position hint
  if (annotation.position === 'bottom') {
    y = height - 40;
  } else if (annotation.position === 'top') {
    y = 40;
  }

  return `<text x="${x}" y="${y}" text-anchor="middle" font-family="system-ui, sans-serif" font-size="12" font-style="italic" fill="#64748b">${escapeXml(annotation.content)}</text>`;
}

/**
 * Wrap text to fit within a given width
 */
function wrapText(text: string, maxWidth: number): string[] {
  // Simple word wrapping - split by spaces and fit within width
  // Rough estimate: 7 pixels per character
  const words = text.split(' ');
  const lines: string[] = [];
  let currentLine = '';
  
  for (const word of words) {
    const testLine = currentLine ? `${currentLine} ${word}` : word;
    const estimatedWidth = testLine.length * 7;
    
    if (estimatedWidth <= maxWidth || !currentLine) {
      currentLine = testLine;
    } else {
      lines.push(currentLine);
      currentLine = word;
    }
  }
  
  if (currentLine) {
    lines.push(currentLine);
  }
  
  return lines.length > 0 ? lines : [text];
}

/**
 * Escape XML special characters
 */
function escapeXml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

/**
 * Render tree diagram
 */
function renderTree(dsl: DiagramDSL, options: RenderOptions): RenderResult {
  const padding = options.padding || 40;

  // Find root node
  const rootNode = dsl.nodes.find((n) => n.kind === 'root');
  if (!rootNode) {
    return {
      svg: '',
      width: 0,
      height: 0,
      error: 'Tree must have a root node',
    };
  }

  // Calculate tree layout (top-down, centered children under parents)
  const nodePositions = calculateTreeLayout(dsl, rootNode.id);

  // Calculate SVG dimensions
  const positions = Object.values(nodePositions);
  const maxX = Math.max(...positions.map((p) => p.x));
  const maxY = Math.max(...positions.map((p) => p.y));
  const width = maxX + NODE_WIDTH + padding * 2;
  const height = maxY + NODE_HEIGHT + padding * 2;

  // Generate SVG
  const elements: string[] = [];

  // Render connections first (so they appear behind nodes)
  for (const connection of dsl.connections) {
    const fromPos = nodePositions[connection.from];
    const toPos = nodePositions[connection.to];

    if (fromPos && toPos) {
      // Draw connection from bottom of parent to top of child
      const fromX = fromPos.x + NODE_WIDTH / 2;
      const fromY = fromPos.y + NODE_HEIGHT;
      const toX = toPos.x + NODE_WIDTH / 2;
      const toY = toPos.y;

      elements.push(renderTreeConnection(fromX, fromY, toX, toY, connection.label));
    }
  }

  // Render nodes
  for (const node of dsl.nodes) {
    const pos = nodePositions[node.id];
    if (pos) {
      elements.push(renderTreeNode(node, pos.x, pos.y));
    }
  }

  // Render annotations if present
  if (dsl.annotations) {
    for (const annotation of dsl.annotations) {
      elements.push(renderAnnotation(annotation, nodePositions, width, height));
    }
  }

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}">
  <defs>
    <marker id="tree-arrow" markerWidth="10" markerHeight="10" refX="9" refY="3" orient="auto" markerUnits="strokeWidth">
      <path d="M0,0 L0,6 L9,3 z" fill="#64748b" />
    </marker>
  </defs>
  ${elements.join('\n  ')}
</svg>`;

  return { svg, width, height };
}

/**
 * Calculate tree layout positions
 */
function calculateTreeLayout(
  dsl: DiagramDSL,
  rootId: string
): Record<string, { x: number; y: number }> {
  const positions: Record<string, { x: number; y: number }> = {};
  const LEVEL_HEIGHT = 150;
  const MIN_NODE_SPACING = 40;

  // Build parent-child relationships
  const childrenMap: Record<string, string[]> = {};
  for (const conn of dsl.connections) {
    if (!childrenMap[conn.from]) {
      childrenMap[conn.from] = [];
    }
    childrenMap[conn.from].push(conn.to);
  }

  // Calculate subtree widths (needed for centering)
  const subtreeWidths: Record<string, number> = {};

  function calculateSubtreeWidth(nodeId: string): number {
    const children = childrenMap[nodeId] || [];
    if (children.length === 0) {
      subtreeWidths[nodeId] = NODE_WIDTH;
      return NODE_WIDTH;
    }

    const childWidths = children.map((childId) => calculateSubtreeWidth(childId));
    const totalChildWidth = childWidths.reduce((sum, w) => sum + w, 0);
    const spacing = (children.length - 1) * MIN_NODE_SPACING;
    const width = Math.max(NODE_WIDTH, totalChildWidth + spacing);
    subtreeWidths[nodeId] = width;
    return width;
  }

  calculateSubtreeWidth(rootId);

  // Position nodes recursively
  function positionNode(nodeId: string, x: number, y: number): void {
    // Center the node in its allocated space
    const subtreeWidth = subtreeWidths[nodeId];
    const nodeX = x + (subtreeWidth - NODE_WIDTH) / 2;

    positions[nodeId] = { x: nodeX, y };

    const children = childrenMap[nodeId] || [];
    if (children.length === 0) return;

    // Calculate starting x for children
    let currentX = x;

    for (const childId of children) {
      const childWidth = subtreeWidths[childId];
      positionNode(childId, currentX, y + LEVEL_HEIGHT);
      currentX += childWidth + MIN_NODE_SPACING;
    }
  }

  positionNode(rootId, 0, 0);

  return positions;
}

/**
 * Render tree node
 */
function renderTreeNode(node: Node, x: number, y: number): string {
  const { kind, label } = node;
  const width = NODE_WIDTH;
  const height = NODE_HEIGHT;

  // Different styles based on node kind
  let fill = '#ffffff';
  let stroke = '#64748b';
  let strokeWidth = 2;

  if (kind === 'root') {
    fill = '#dbeafe';
    stroke = '#3b82f6';
    strokeWidth = 3;
  } else if (kind === 'leaf') {
    fill = '#f0fdf4';
    stroke = '#22c55e';
  } else if (kind === 'branch') {
    fill = '#fef3c7';
    stroke = '#f59e0b';
  }

  // Wrap text
  const lines = wrapText(label, width - 16);
  const lineHeight = 16;
  const totalTextHeight = lines.length * lineHeight;
  const textY = y + height / 2 - totalTextHeight / 2 + lineHeight * 0.75;

  const textElements = lines
    .map((line, i) => {
      return `<text x="${x + width / 2}" y="${textY + i * lineHeight}" text-anchor="middle" font-family="system-ui, sans-serif" font-size="13" fill="#1e293b">${escapeXml(line)}</text>`;
    })
    .join('\n    ');

  return `<g>
    <rect x="${x}" y="${y}" width="${width}" height="${height}" rx="8" fill="${fill}" stroke="${stroke}" stroke-width="${strokeWidth}" />
    ${textElements}
  </g>`;
}

/**
 * Render tree connection
 */
function renderTreeConnection(
  fromX: number,
  fromY: number,
  toX: number,
  toY: number,
  label?: string
): string {
  // Draw a simple line from parent bottom to child top
  const elements: string[] = [];

  elements.push(
    `<line x1="${fromX}" y1="${fromY}" x2="${toX}" y2="${toY}" stroke="#64748b" stroke-width="2" marker-end="url(#tree-arrow)" />`
  );

  // Add label if present
  if (label) {
    const midX = (fromX + toX) / 2;
    const midY = (fromY + toY) / 2;
    elements.push(
      `<text x="${midX + 5}" y="${midY - 5}" font-family="system-ui, sans-serif" font-size="11" fill="#64748b">${escapeXml(label)}</text>`
    );
  }

  return elements.join('\n  ');
}

/**
 * Render concept map diagram
 */
function renderConceptMap(dsl: DiagramDSL, options: RenderOptions): RenderResult {
  const padding = options.padding || 40;

  // Use force-directed layout for concept maps
  const nodePositions = calculateForceDirectedLayout(dsl);

  // Calculate SVG dimensions
  const positions = Object.values(nodePositions);
  const maxX = Math.max(...positions.map((p) => p.x));
  const maxY = Math.max(...positions.map((p) => p.y));
  const minX = Math.min(...positions.map((p) => p.x));
  const minY = Math.min(...positions.map((p) => p.y));
  
  const width = maxX - minX + NODE_WIDTH + padding * 2;
  const height = maxY - minY + NODE_HEIGHT + padding * 2;
  
  // Adjust positions to account for padding
  const offsetX = -minX + padding;
  const offsetY = -minY + padding;

  // Generate SVG
  const elements: string[] = [];

  // Render connections first
  for (const connection of dsl.connections) {
    const fromPos = nodePositions[connection.from];
    const toPos = nodePositions[connection.to];

    if (fromPos && toPos) {
      const fromX = fromPos.x + offsetX + NODE_WIDTH / 2;
      const fromY = fromPos.y + offsetY + NODE_HEIGHT / 2;
      const toX = toPos.x + offsetX + NODE_WIDTH / 2;
      const toY = toPos.y + offsetY + NODE_HEIGHT / 2;

      elements.push(
        renderConceptMapConnection(fromX, fromY, toX, toY, connection.label, connection.directed)
      );
    }
  }

  // Render nodes
  for (const node of dsl.nodes) {
    const pos = nodePositions[node.id];
    if (pos) {
      elements.push(renderConceptMapNode(node, pos.x + offsetX, pos.y + offsetY));
    }
  }

  // Render annotations if present
  if (dsl.annotations) {
    for (const annotation of dsl.annotations) {
      const adjustedPositions: Record<string, { x: number; y: number }> = {};
      for (const [id, pos] of Object.entries(nodePositions)) {
        adjustedPositions[id] = { x: pos.x + offsetX, y: pos.y + offsetY };
      }
      elements.push(renderAnnotation(annotation, adjustedPositions, width, height));
    }
  }

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}">
  <defs>
    <marker id="concept-arrow" markerWidth="10" markerHeight="10" refX="9" refY="3" orient="auto" markerUnits="strokeWidth">
      <path d="M0,0 L0,6 L9,3 z" fill="#64748b" />
    </marker>
  </defs>
  ${elements.join('\n  ')}
</svg>`;

  return { svg, width, height };
}

/**
 * Calculate force-directed layout for concept maps
 * Simplified version - positions nodes to minimize overlaps and edge crossings
 */
function calculateForceDirectedLayout(
  dsl: DiagramDSL
): Record<string, { x: number; y: number }> {
  const positions: Record<string, { x: number; y: number }> = {};
  
  // Initial circular layout
  const nodeCount = dsl.nodes.length;
  const radius = Math.max(200, nodeCount * 30);
  
  dsl.nodes.forEach((node, i) => {
    const angle = (2 * Math.PI * i) / nodeCount;
    positions[node.id] = {
      x: Math.cos(angle) * radius,
      y: Math.sin(angle) * radius,
    };
  });

  // Simple iterations to spread nodes apart
  for (let iter = 0; iter < 50; iter++) {
    const forces: Record<string, { x: number; y: number }> = {};
    
    // Initialize forces
    for (const node of dsl.nodes) {
      forces[node.id] = { x: 0, y: 0 };
    }

    // Repulsive forces between all nodes
    for (let i = 0; i < dsl.nodes.length; i++) {
      for (let j = i + 1; j < dsl.nodes.length; j++) {
        const node1 = dsl.nodes[i];
        const node2 = dsl.nodes[j];
        
        const pos1 = positions[node1.id];
        const pos2 = positions[node2.id];
        
        const dx = pos2.x - pos1.x;
        const dy = pos2.y - pos1.y;
        const dist = Math.sqrt(dx * dx + dy * dy) || 1;
        
        const repulsion = 1000 / (dist * dist);
        const fx = (dx / dist) * repulsion;
        const fy = (dy / dist) * repulsion;
        
        forces[node1.id].x -= fx;
        forces[node1.id].y -= fy;
        forces[node2.id].x += fx;
        forces[node2.id].y += fy;
      }
    }

    // Attractive forces along edges
    for (const conn of dsl.connections) {
      const pos1 = positions[conn.from];
      const pos2 = positions[conn.to];
      
      if (pos1 && pos2) {
        const dx = pos2.x - pos1.x;
        const dy = pos2.y - pos1.y;
        const dist = Math.sqrt(dx * dx + dy * dy) || 1;
        
        const attraction = dist / 200;
        const fx = (dx / dist) * attraction;
        const fy = (dy / dist) * attraction;
        
        forces[conn.from].x += fx;
        forces[conn.from].y += fy;
        forces[conn.to].x -= fx;
        forces[conn.to].y -= fy;
      }
    }

    // Apply forces with damping
    const damping = 0.5;
    for (const node of dsl.nodes) {
      positions[node.id].x += forces[node.id].x * damping;
      positions[node.id].y += forces[node.id].y * damping;
    }
  }

  return positions;
}

/**
 * Render concept map node
 */
function renderConceptMapNode(node: Node, x: number, y: number): string {
  const { label } = node;
  const width = NODE_WIDTH;
  const height = NODE_HEIGHT;

  // Ellipse for concept nodes
  const cx = x + width / 2;
  const cy = y + height / 2;
  const rx = width / 2;
  const ry = height / 2;

  // Wrap text
  const lines = wrapText(label, width - 20);
  const lineHeight = 16;
  const totalTextHeight = lines.length * lineHeight;
  const textY = cy - totalTextHeight / 2 + lineHeight * 0.75;

  const textElements = lines
    .map((line, i) => {
      return `<text x="${cx}" y="${textY + i * lineHeight}" text-anchor="middle" font-family="system-ui, sans-serif" font-size="13" fill="#1e293b">${escapeXml(line)}</text>`;
    })
    .join('\n    ');

  return `<g>
    <ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="#fef9c3" stroke="#ca8a04" stroke-width="2" />
    ${textElements}
  </g>`;
}

/**
 * Render concept map connection
 */
function renderConceptMapConnection(
  fromX: number,
  fromY: number,
  toX: number,
  toY: number,
  label?: string,
  directed?: boolean
): string {
  const elements: string[] = [];
  
  const marker = directed !== false ? 'marker-end="url(#concept-arrow)"' : '';
  
  elements.push(
    `<line x1="${fromX}" y1="${fromY}" x2="${toX}" y2="${toY}" stroke="#64748b" stroke-width="2" ${marker} />`
  );

  // Add label if present
  if (label) {
    const midX = (fromX + toX) / 2;
    const midY = (fromY + toY) / 2;
    
    // Background rectangle for readability
    const labelWidth = Math.min(label.length * 7, 100);
    elements.push(
      `<rect x="${midX - labelWidth / 2}" y="${midY - 10}" width="${labelWidth}" height="18" fill="white" stroke="#e2e8f0" stroke-width="1" rx="3" />`
    );
    elements.push(
      `<text x="${midX}" y="${midY + 3}" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11" fill="#475569">${escapeXml(label)}</text>`
    );
  }

  return elements.join('\n  ');
}

/**
 * Render timeline diagram
 */
function renderTimeline(dsl: DiagramDSL, options: RenderOptions): RenderResult {
  const padding = options.padding || 60;
  
  // Sort nodes by metadata.time if available, otherwise by order
  const sortedNodes = [...dsl.nodes].sort((a, b) => {
    const timeA = (a.metadata?.time as number) || 0;
    const timeB = (b.metadata?.time as number) || 0;
    return timeA - timeB;
  });

  // Calculate horizontal spacing
  const TIMELINE_SPACING = 180;
  const TIMELINE_HEIGHT = 400;
  const nodePositions: Record<string, { x: number; y: number }> = {};
  
  sortedNodes.forEach((node, i) => {
    nodePositions[node.id] = {
      x: padding + i * TIMELINE_SPACING,
      y: TIMELINE_HEIGHT / 2 - NODE_HEIGHT / 2,
    };
  });

  const width = padding * 2 + (sortedNodes.length - 1) * TIMELINE_SPACING + NODE_WIDTH;
  const height = TIMELINE_HEIGHT + padding * 2;

  // Generate SVG
  const elements: string[] = [];

  // Draw timeline axis
  const axisY = TIMELINE_HEIGHT / 2 + NODE_HEIGHT / 2 + 30;
  elements.push(
    `<line x1="${padding}" y1="${axisY}" x2="${width - padding}" y2="${axisY}" stroke="#94a3b8" stroke-width="3" />`
  );

  // Render nodes
  for (const node of sortedNodes) {
    const pos = nodePositions[node.id];
    if (pos) {
      elements.push(renderTimelineNode(node, pos.x, pos.y, axisY));
    }
  }

  // Render connections if any
  for (const connection of dsl.connections) {
    const fromPos = nodePositions[connection.from];
    const toPos = nodePositions[connection.to];

    if (fromPos && toPos) {
      const fromX = fromPos.x + NODE_WIDTH / 2;
      const fromY = fromPos.y + NODE_HEIGHT / 2;
      const toX = toPos.x + NODE_WIDTH / 2;
      const toY = toPos.y + NODE_HEIGHT / 2;

      elements.push(
        `<path d="M ${fromX} ${fromY} Q ${(fromX + toX) / 2} ${Math.min(fromY, toY) - 40} ${toX} ${toY}" fill="none" stroke="#cbd5e1" stroke-width="2" stroke-dasharray="5,5" />`
      );
    }
  }

  // Render annotations if present
  if (dsl.annotations) {
    for (const annotation of dsl.annotations) {
      elements.push(renderAnnotation(annotation, nodePositions, width, height));
    }
  }

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}">
  ${elements.join('\n  ')}
</svg>`;

  return { svg, width, height };
}

/**
 * Render timeline node
 */
function renderTimelineNode(node: Node, x: number, y: number, axisY: number): string {
  const { label } = node;
  const width = NODE_WIDTH;
  const height = NODE_HEIGHT;

  // Wrap text
  const lines = wrapText(label, width - 16);
  const lineHeight = 14;
  const totalTextHeight = lines.length * lineHeight;
  const textY = y + height / 2 - totalTextHeight / 2 + lineHeight * 0.75;

  const textElements = lines
    .map((line, i) => {
      return `<text x="${x + width / 2}" y="${textY + i * lineHeight}" text-anchor="middle" font-family="system-ui, sans-serif" font-size="12" fill="#1e293b">${escapeXml(line)}</text>`;
    })
    .join('\n    ');

  // Line connecting node to timeline axis
  const lineX = x + width / 2;
  const lineY1 = y + height;
  const lineY2 = axisY;

  return `<g>
    <line x1="${lineX}" y1="${lineY1}" x2="${lineX}" y2="${lineY2}" stroke="#94a3b8" stroke-width="2" />
    <circle cx="${lineX}" cy="${lineY2}" r="5" fill="#3b82f6" />
    <rect x="${x}" y="${y}" width="${width}" height="${height}" rx="6" fill="#eff6ff" stroke="#3b82f6" stroke-width="2" />
    ${textElements}
  </g>`;
}
