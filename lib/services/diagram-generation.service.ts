import { createAIProvider } from '@/lib/ai';
import { diagramDSLSchema, validateDiagram, type DiagramDSL } from '@/lib/schemas/diagram';
import type { ConceptContent } from '@/lib/schemas/content';
import type { RetrievalContext } from './retrieval.service';
import { z } from 'zod';

/**
 * Supported diagram types for AI generation
 * Only types with implemented renderers
 */
const SUPPORTED_DIAGRAM_TYPES = ['flowchart', 'state-machine', 'architecture', 'tree', 'concept-map', 'timeline'] as const;
type SupportedDiagramType = (typeof SUPPORTED_DIAGRAM_TYPES)[number];

/**
 * Diagram generation options
 */
export interface DiagramGenerationOptions {
  maxDiagrams?: number; // Maximum number of diagrams to generate (default: 2)
  preferredTypes?: SupportedDiagramType[]; // Preferred diagram types
}

/**
 * Diagram generation result
 */
export interface DiagramGenerationResult {
  diagrams: DiagramDSL[];
  generatedAt: string;
}

/**
 * Service for AI-powered diagram generation
 */
export class DiagramGenerationService {
  /**
   * Generate diagrams for a topic based on its content
   */
  static async generateDiagrams(
    topicContext: RetrievalContext,
    existingContent: ConceptContent,
    options: DiagramGenerationOptions = {}
  ): Promise<DiagramGenerationResult> {
    const { maxDiagrams = 2, preferredTypes = ['flowchart', 'state-machine', 'tree', 'concept-map'] } = options;

    // Build prompt for diagram generation
    const systemPrompt = this.buildSystemPrompt(topicContext, existingContent, preferredTypes);
    const prompt = this.buildPrompt(topicContext, existingContent);

    // Generate diagrams using AI
    const aiProvider = createAIProvider();
    const model = process.env.GEMINI_MODEL || 'gemini-3.8-flash';

    // Schema for AI response (array of diagrams)
    const diagramArraySchema = z.object({
      diagrams: z.array(diagramDSLSchema).max(maxDiagrams),
    });

    try {
      const result = await aiProvider.generateStructured({
        prompt,
        systemPrompt,
        schema: diagramArraySchema,
        temperature: 0.4, // Moderate creativity for diagram generation
        model,
      });

      // Validate each diagram
      const validDiagrams: DiagramDSL[] = [];
      const errors: string[] = [];

      for (const diagram of result.data.diagrams) {
        // Validate diagram type is supported
        if (!SUPPORTED_DIAGRAM_TYPES.includes(diagram.type as any)) {
          errors.push(
            `Unsupported diagram type: ${diagram.type}. Supported types: ${SUPPORTED_DIAGRAM_TYPES.join(', ')}`
          );
          continue;
        }

        // Validate diagram semantics
        const validation = validateDiagram(diagram);
        if (!validation.valid) {
          errors.push(
            `Diagram "${diagram.title}" validation failed: ${validation.errors.map((e) => e.message).join(', ')}`
          );
          continue;
        }

        validDiagrams.push(diagram);
      }

      // If no valid diagrams, throw error with details
      if (validDiagrams.length === 0) {
        throw new Error(
          `No valid diagrams generated. Errors: ${errors.join('; ') || 'Unknown validation failure'}`
        );
      }

      // Log warnings for invalid diagrams but proceed with valid ones
      if (errors.length > 0) {
        console.warn('Some diagrams failed validation:', errors);
      }

      return {
        diagrams: validDiagrams,
        generatedAt: new Date().toISOString(),
      };
    } catch (error) {
      // Wrap AI provider errors with context
      if (error instanceof Error) {
        if (error.message.includes('rate limit') || error.message.includes('quota')) {
          throw new Error(
            'AI service rate limit exceeded. Please try again in a few minutes.'
          );
        }
        if (error.message.includes('VALIDATION_ERROR')) {
          throw new Error(
            'AI generated invalid diagram structure. This is likely a temporary issue - please try regenerating.'
          );
        }
      }
      throw error;
    }
  }

  /**
   * Build system prompt for diagram generation
   */
  private static buildSystemPrompt(
    context: RetrievalContext,
    content: ConceptContent,
    preferredTypes: SupportedDiagramType[]
  ): string {
    return `You are an expert at creating educational diagrams for "${context.courseContext.courseTitle}".

Your task is to generate SEMANTIC diagram specifications (not visual/SVG diagrams) for the topic "${context.courseContext.topicTitle}".

CRITICAL RULES:
1. Generate diagrams that explain the ACTUAL topic content, not generic examples
2. Base diagrams on the provided concept explanations and source material
3. Use ONLY these diagram types: ${preferredTypes.join(', ')}
4. Generate 1-2 diagrams that are most relevant to the topic
5. Each diagram must be semantically valid according to its type rules
6. Use clear, descriptive labels for all nodes and connections
7. Make diagrams educational - they should help students understand the concept

DIAGRAM TYPES AND RULES:

**flowchart** (process flows, algorithms, decision logic):
- Must have exactly 1 start node (kind: "start")
- Must have at least 1 end node (kind: "end")
- Use "decision" nodes for branching (must have 2+ outgoing connections with labels)
- Use "process" nodes for steps/actions
- All non-end nodes must have outgoing connections
- Good for: algorithms, workflows, conditional logic

**state-machine** (states and transitions):
- Must have exactly 1 initial state (kind: "initial")
- Use "state" for regular states
- Use "final" for terminal states (optional)
- ALL transitions (connections) MUST have labels describing the trigger/event
- Good for: process states, lifecycle, mode transitions

**architecture** (system components and relationships):
- Use "layer", "component", "service", "database", "external" as node kinds
- Use "relationship" field in connections to describe dependencies
- Good for: system structure, component relationships, architectural patterns

**tree** (hierarchical structures and classifications):
- Must have exactly 1 root node (kind: "root")
- Use "branch" for internal nodes, "leaf" for terminal nodes
- Each non-root node must have exactly 1 parent (incoming connection)
- No cycles allowed
- Good for: taxonomies, organizational charts, classification hierarchies, file systems

**concept-map** (concepts and their relationships):
- Use "concept" as node kind
- Connections should have descriptive labels explaining the relationship
- Can be directed or undirected (set directed: false for bidirectional)
- Good for: showing relationships between ideas, cause-effect, dependencies

**timeline** (chronological events):
- Nodes represent events in sequence
- Can include optional metadata.time (numeric) for precise ordering
- Connections show causal relationships (optional)
- Good for: historical events, project phases, process steps over time

SEMANTIC DIAGRAM FORMAT:
Generate a JSON object with a "diagrams" array containing 1-2 diagram objects. Each diagram must have:
- version: "1.0" (always)
- type: one of ${preferredTypes.join(', ')}
- title: clear, descriptive title related to the topic
- nodes: array of { id, label, kind }
- connections: array of { id, from, to, label?, relationship? }

VALIDATION REQUIREMENTS:
- All node IDs must be unique within a diagram
- All connection IDs must be unique within a diagram
- connection.from and connection.to must reference existing node IDs
- Follow type-specific rules (start/end nodes, decision branches, transition labels)

CONTENT TO VISUALIZE:
Topic: ${context.courseContext.topicTitle}
Definition: ${content.definition || 'N/A'}
Key Points: ${content.keyPoints?.join(', ') || 'N/A'}
Technical Explanation: ${content.technicalExplanation ? content.technicalExplanation.substring(0, 500) + '...' : 'N/A'}

Choose diagram types that best explain THIS specific topic. Do NOT generate generic placeholder diagrams.`;
  }

  /**
   * Build user prompt with context
   */
  private static buildPrompt(
    context: RetrievalContext,
    content: ConceptContent
  ): string {
    let prompt = `Generate 1-2 educational diagrams for: ${context.courseContext.topicTitle}\n\n`;

    prompt += `Course: ${context.courseContext.courseTitle}\n`;
    prompt += `Unit: ${context.courseContext.unitTitle}\n\n`;

    if (context.courseContext.topicDescription) {
      prompt += `Topic Description: ${context.courseContext.topicDescription}\n\n`;
    }

    prompt += `Generated Content Summary:\n`;
    if (content.definition) {
      prompt += `Definition: ${content.definition}\n`;
    }
    if (content.simpleExplanation) {
      prompt += `Simple Explanation: ${content.simpleExplanation.substring(0, 300)}${content.simpleExplanation.length > 300 ? '...' : ''}\n`;
    }
    if (content.keyPoints && content.keyPoints.length > 0) {
      prompt += `Key Points: ${content.keyPoints.join(', ')}\n`;
    }

    if (context.chunks.length > 0) {
      prompt += `\nRelevant course material:\n`;
      context.chunks.slice(0, 2).forEach((chunk, index) => {
        prompt += `[Source ${index + 1}: ${chunk.source.filename}]\n${chunk.content.substring(0, 400)}...\n\n`;
      });
    }

    prompt += `\nGenerate diagrams that help students understand this specific topic. Focus on the actual concepts and processes described above.`;

    return prompt;
  }

  /**
   * Validate a diagram array before persistence
   */
  static validateDiagrams(diagrams: DiagramDSL[]): { valid: boolean; errors: string[] } {
    const errors: string[] = [];

    for (let i = 0; i < diagrams.length; i++) {
      const diagram = diagrams[i];

      // Check type is supported
      if (!SUPPORTED_DIAGRAM_TYPES.includes(diagram.type as any)) {
        errors.push(
          `Diagram ${i + 1} ("${diagram.title}"): Unsupported type "${diagram.type}"`
        );
        continue;
      }

      // Validate diagram semantics
      const validation = validateDiagram(diagram);
      if (!validation.valid) {
        errors.push(
          `Diagram ${i + 1} ("${diagram.title}"): ${validation.errors.map((e) => e.message).join(', ')}`
        );
      }
    }

    return {
      valid: errors.length === 0,
      errors,
    };
  }
}
