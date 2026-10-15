import { z } from 'zod';

/**
 * Academic Diagram DSL Schema
 * Semantic representation of educational diagrams
 * Based on docs/09-diagram-dsl.md
 */

// ============================================================================
// Core Types
// ============================================================================

export const diagramTypeSchema = z.enum([
  'flowchart',
  'state-machine',
  'architecture',
  'tree',
  'graph',
  'gantt',
  'sequence',
  'memory-layout',
  'concept-map',
  'resource-allocation',
  'timeline',
]);

export type DiagramType = z.infer<typeof diagramTypeSchema>;

// ============================================================================
// Node Schema
// ============================================================================

export const nodeSchema = z.object({
  id: z.string().min(1),
  label: z.string(),
  kind: z.string(),
  description: z.string().optional(),
  metadata: z.record(z.string(), z.unknown()).optional(),
  styleHint: z.string().optional(),
});

export type Node = z.infer<typeof nodeSchema>;

// ============================================================================
// Connection Schema
// ============================================================================

export const connectionSchema = z.object({
  id: z.string().min(1),
  from: z.string().min(1),
  to: z.string().min(1),
  label: z.string().optional(),
  relationship: z.string().optional(),
  directed: z.boolean().optional(),
  styleHint: z.string().optional(),
});

export type Connection = z.infer<typeof connectionSchema>;

// ============================================================================
// Annotation Schema
// ============================================================================

export const annotationSchema = z.object({
  id: z.string().min(1),
  content: z.string(),
  targetNodeIds: z.array(z.string()).optional(),
  targetConnectionIds: z.array(z.string()).optional(),
  position: z.enum(['top', 'bottom', 'left', 'right', 'center']).optional(),
});

export type Annotation = z.infer<typeof annotationSchema>;

// ============================================================================
// Animation Schema
// ============================================================================

export const animationStepSchema = z.object({
  highlightNodes: z.array(z.string()).optional(),
  highlightConnections: z.array(z.string()).optional(),
  annotations: z.array(annotationSchema).optional(),
  explanation: z.string(),
  duration: z.number().int().positive().optional(),
});

export type AnimationStep = z.infer<typeof animationStepSchema>;

export const animationSequenceSchema = z.object({
  steps: z.array(animationStepSchema),
});

export type AnimationSequence = z.infer<typeof animationSequenceSchema>;

// ============================================================================
// Base Diagram Schema
// ============================================================================

export const diagramDSLSchema = z.object({
  version: z.literal('1.0'),
  type: diagramTypeSchema,
  title: z.string().min(1).max(300),
  nodes: z.array(nodeSchema),
  connections: z.array(connectionSchema),
  annotations: z.array(annotationSchema).optional(),
  animation: animationSequenceSchema.nullable().optional(),
  metadata: z.record(z.string(), z.unknown()).optional(),
});

export type DiagramDSL = z.infer<typeof diagramDSLSchema>;

// ============================================================================
// Validation Result Types
// ============================================================================

export interface ValidationError {
  path: string[];
  message: string;
  code: string;
}

export interface ValidationResult {
  valid: boolean;
  errors: ValidationError[];
}

// ============================================================================
// Common Validation Functions
// ============================================================================

/**
 * Validate basic diagram structure (common to all diagram types)
 */
export function validateDiagramStructure(dsl: DiagramDSL): ValidationResult {
  const errors: ValidationError[] = [];

  // 1. All node IDs must be unique
  const nodeIds = new Set<string>();
  for (const node of dsl.nodes) {
    if (nodeIds.has(node.id)) {
      errors.push({
        path: ['nodes'],
        message: `Duplicate node ID: ${node.id}`,
        code: 'DUPLICATE_NODE_ID',
      });
    }
    nodeIds.add(node.id);
  }

  // 2. All connection IDs must be unique
  const connectionIds = new Set<string>();
  for (const connection of dsl.connections) {
    if (connectionIds.has(connection.id)) {
      errors.push({
        path: ['connections'],
        message: `Duplicate connection ID: ${connection.id}`,
        code: 'DUPLICATE_CONNECTION_ID',
      });
    }
    connectionIds.add(connection.id);
  }

  // 3. Connection endpoints must reference existing nodes
  for (const connection of dsl.connections) {
    if (!nodeIds.has(connection.from)) {
      errors.push({
        path: ['connections', connection.id, 'from'],
        message: `Connection references non-existent node: ${connection.from}`,
        code: 'INVALID_NODE_REFERENCE',
      });
    }
    if (!nodeIds.has(connection.to)) {
      errors.push({
        path: ['connections', connection.id, 'to'],
        message: `Connection references non-existent node: ${connection.to}`,
        code: 'INVALID_NODE_REFERENCE',
      });
    }
  }

  // 4. Animation references must point to existing nodes/connections
  if (dsl.animation) {
    for (let i = 0; i < dsl.animation.steps.length; i++) {
      const step = dsl.animation.steps[i];

      if (step.highlightNodes) {
        for (const nodeId of step.highlightNodes) {
          if (!nodeIds.has(nodeId)) {
            errors.push({
              path: ['animation', 'steps', `${i}`, 'highlightNodes'],
              message: `Animation step references non-existent node: ${nodeId}`,
              code: 'INVALID_ANIMATION_NODE_REFERENCE',
            });
          }
        }
      }

      if (step.highlightConnections) {
        for (const connId of step.highlightConnections) {
          if (!connectionIds.has(connId)) {
            errors.push({
              path: ['animation', 'steps', `${i}`, 'highlightConnections'],
              message: `Animation step references non-existent connection: ${connId}`,
              code: 'INVALID_ANIMATION_CONNECTION_REFERENCE',
            });
          }
        }
      }
    }
  }

  // 5. Annotation targets must reference existing nodes/connections
  const allAnnotations = [...(dsl.annotations || [])];
  if (dsl.animation) {
    for (const step of dsl.animation.steps) {
      if (step.annotations) {
        allAnnotations.push(...step.annotations);
      }
    }
  }

  for (const annotation of allAnnotations) {
    if (annotation.targetNodeIds) {
      for (const nodeId of annotation.targetNodeIds) {
        if (!nodeIds.has(nodeId)) {
          errors.push({
            path: ['annotations', annotation.id, 'targetNodeIds'],
            message: `Annotation references non-existent node: ${nodeId}`,
            code: 'INVALID_ANNOTATION_NODE_REFERENCE',
          });
        }
      }
    }

    if (annotation.targetConnectionIds) {
      for (const connId of annotation.targetConnectionIds) {
        if (!connectionIds.has(connId)) {
          errors.push({
            path: ['annotations', annotation.id, 'targetConnectionIds'],
            message: `Annotation references non-existent connection: ${connId}`,
            code: 'INVALID_ANNOTATION_CONNECTION_REFERENCE',
          });
        }
      }
    }
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

// ============================================================================
// Type-Specific Validators
// ============================================================================

/**
 * Validate flowchart diagrams
 */
export function validateFlowchart(dsl: DiagramDSL): ValidationResult {
  const errors: ValidationError[] = [];

  // Must have exactly one start node
  const startNodes = dsl.nodes.filter((n) => n.kind === 'start');
  if (startNodes.length === 0) {
    errors.push({
      path: ['nodes'],
      message: 'Flowchart must have exactly one start node',
      code: 'MISSING_START_NODE',
    });
  } else if (startNodes.length > 1) {
    errors.push({
      path: ['nodes'],
      message: 'Flowchart must have exactly one start node',
      code: 'MULTIPLE_START_NODES',
    });
  }

  // Must have at least one end node
  const endNodes = dsl.nodes.filter((n) => n.kind === 'end');
  if (endNodes.length === 0) {
    errors.push({
      path: ['nodes'],
      message: 'Flowchart must have at least one end node',
      code: 'MISSING_END_NODE',
    });
  }

  // Decision nodes must have 2+ outgoing connections
  const decisionNodes = dsl.nodes.filter((n) => n.kind === 'decision');
  for (const node of decisionNodes) {
    const outgoing = dsl.connections.filter((c) => c.from === node.id);
    if (outgoing.length < 2) {
      errors.push({
        path: ['nodes', node.id],
        message: `Decision node ${node.id} must have at least 2 outgoing connections`,
        code: 'INVALID_DECISION_NODE',
      });
    }
  }

  // All nodes except end nodes must have outgoing connections
  for (const node of dsl.nodes) {
    if (node.kind !== 'end') {
      const outgoing = dsl.connections.filter((c) => c.from === node.id);
      if (outgoing.length === 0) {
        errors.push({
          path: ['nodes', node.id],
          message: `Non-end node ${node.id} must have at least one outgoing connection`,
          code: 'DANGLING_NODE',
        });
      }
    }
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

/**
 * Validate state machine diagrams
 */
export function validateStateMachine(dsl: DiagramDSL): ValidationResult {
  const errors: ValidationError[] = [];

  // Must have exactly one initial state
  const initialStates = dsl.nodes.filter((n) => n.kind === 'initial');
  if (initialStates.length === 0) {
    errors.push({
      path: ['nodes'],
      message: 'State machine must have exactly one initial state',
      code: 'MISSING_INITIAL_STATE',
    });
  } else if (initialStates.length > 1) {
    errors.push({
      path: ['nodes'],
      message: 'State machine must have exactly one initial state',
      code: 'MULTIPLE_INITIAL_STATES',
    });
  }

  // All connections must have labels (transition triggers)
  for (const connection of dsl.connections) {
    if (!connection.label || connection.label.trim() === '') {
      errors.push({
        path: ['connections', connection.id],
        message: `State machine transition ${connection.id} must have a label`,
        code: 'MISSING_TRANSITION_LABEL',
      });
    }
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

/**
 * Validate tree diagrams
 */
export function validateTree(dsl: DiagramDSL): ValidationResult {
  const errors: ValidationError[] = [];

  // Must have exactly one root node
  const rootNodes = dsl.nodes.filter((n) => n.kind === 'root');
  if (rootNodes.length === 0) {
    errors.push({
      path: ['nodes'],
      message: 'Tree must have exactly one root node',
      code: 'MISSING_ROOT_NODE',
    });
    return { valid: false, errors };
  } else if (rootNodes.length > 1) {
    errors.push({
      path: ['nodes'],
      message: 'Tree must have exactly one root node',
      code: 'MULTIPLE_ROOT_NODES',
    });
    return { valid: false, errors };
  }

  const rootId = rootNodes[0].id;

  // Root must have no incoming connections
  const rootIncoming = dsl.connections.filter((c) => c.to === rootId);
  if (rootIncoming.length > 0) {
    errors.push({
      path: ['nodes', rootId],
      message: 'Root node must have no incoming connections',
      code: 'ROOT_HAS_INCOMING',
    });
  }

  // Each non-root node must have exactly one incoming connection (parent)
  for (const node of dsl.nodes) {
    if (node.id !== rootId) {
      const incoming = dsl.connections.filter((c) => c.to === node.id);
      if (incoming.length === 0) {
        errors.push({
          path: ['nodes', node.id],
          message: `Non-root node ${node.id} must have exactly one parent`,
          code: 'MISSING_PARENT',
        });
      } else if (incoming.length > 1) {
        errors.push({
          path: ['nodes', node.id],
          message: `Non-root node ${node.id} must have exactly one parent`,
          code: 'MULTIPLE_PARENTS',
        });
      }
    }
  }

  // Check for cycles using DFS
  const visited = new Set<string>();
  const recStack = new Set<string>();

  function hasCycle(nodeId: string): boolean {
    visited.add(nodeId);
    recStack.add(nodeId);

    const outgoing = dsl.connections.filter((c) => c.from === nodeId);
    for (const conn of outgoing) {
      if (!visited.has(conn.to)) {
        if (hasCycle(conn.to)) {
          return true;
        }
      } else if (recStack.has(conn.to)) {
        return true;
      }
    }

    recStack.delete(nodeId);
    return false;
  }

  if (hasCycle(rootId)) {
    errors.push({
      path: ['connections'],
      message: 'Tree must be acyclic (no cycles allowed)',
      code: 'TREE_HAS_CYCLE',
    });
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

/**
 * Validate gantt chart diagrams
 */
export function validateGantt(dsl: DiagramDSL): ValidationResult {
  const errors: ValidationError[] = [];

  // All nodes must have startTime and endTime metadata
  for (const node of dsl.nodes) {
    const { metadata } = node;

    if (!metadata) {
      errors.push({
        path: ['nodes', node.id],
        message: `Gantt node ${node.id} must have metadata with startTime and endTime`,
        code: 'MISSING_TIME_METADATA',
      });
      continue;
    }

    const startTime = metadata.startTime;
    const endTime = metadata.endTime;

    if (typeof startTime !== 'number') {
      errors.push({
        path: ['nodes', node.id, 'metadata', 'startTime'],
        message: `Gantt node ${node.id} must have numeric startTime`,
        code: 'INVALID_START_TIME',
      });
    }

    if (typeof endTime !== 'number') {
      errors.push({
        path: ['nodes', node.id, 'metadata', 'endTime'],
        message: `Gantt node ${node.id} must have numeric endTime`,
        code: 'INVALID_END_TIME',
      });
    }

    if (typeof startTime === 'number' && typeof endTime === 'number' && endTime <= startTime) {
      errors.push({
        path: ['nodes', node.id, 'metadata'],
        message: `Gantt node ${node.id} endTime must be greater than startTime`,
        code: 'INVALID_TIME_RANGE',
      });
    }
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

// ============================================================================
// Main Validation Function
// ============================================================================

/**
 * Validate a diagram DSL with both structure and type-specific rules
 */
export function validateDiagram(dsl: DiagramDSL): ValidationResult {
  // First validate base structure
  const structureResult = validateDiagramStructure(dsl);
  if (!structureResult.valid) {
    return structureResult;
  }

  // Then validate type-specific semantics
  let typeResult: ValidationResult;

  switch (dsl.type) {
    case 'flowchart':
      typeResult = validateFlowchart(dsl);
      break;
    case 'state-machine':
      typeResult = validateStateMachine(dsl);
      break;
    case 'tree':
      typeResult = validateTree(dsl);
      break;
    case 'gantt':
      typeResult = validateGantt(dsl);
      break;
    case 'architecture':
    case 'graph':
    case 'sequence':
    case 'memory-layout':
    case 'concept-map':
    case 'resource-allocation':
    case 'timeline':
      // These types have flexible structure, no additional validation
      typeResult = { valid: true, errors: [] };
      break;
    default:
      typeResult = {
        valid: false,
        errors: [
          {
            path: ['type'],
            message: `Unknown diagram type: ${dsl.type}`,
            code: 'UNKNOWN_DIAGRAM_TYPE',
          },
        ],
      };
  }

  return typeResult;
}

// ============================================================================
// Database Type for Diagrams
// ============================================================================

export interface DiagramRecord {
  id: string;
  topic_id: string | null;
  course_id: string;
  title: string;
  dsl_data: DiagramDSL;
  diagram_type: DiagramType;
  prompt_version: string | null;
  model_version: string | null;
  created_at: string;
  updated_at: string;
}
