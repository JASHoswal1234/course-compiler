import { z } from 'zod';
import { diagramDSLSchema } from './diagram';

/**
 * Content Schema
 * Structured academic content for topics
 */

// Source reference schema
export const sourceReferenceSchema = z.object({
  documentId: z.string().uuid(),
  filename: z.string(),
  chunkId: z.string().uuid().optional(),
  page: z.number().int().positive().optional(),
  section: z.string().optional(),
});

export type SourceReference = z.infer<typeof sourceReferenceSchema>;

// AI-generated reference schema (less strict, no UUIDs required)
export const aiGeneratedReferenceSchema = z.object({
  filename: z.string(),
  page: z.number().int().positive().optional(),
  section: z.string().optional(),
});

export type AIGeneratedReference = z.infer<typeof aiGeneratedReferenceSchema>;

// Example schema (conceptual examples with structured content)
export const exampleSchema = z.object({
  title: z.string(),
  description: z.string(),
  explanation: z.string().optional(),
});

export type Example = z.infer<typeof exampleSchema>;

// Code example schema
export const codeExampleSchema = z.object({
  language: z.string(),
  code: z.string(),
  explanation: z.string().optional(),
});

export type CodeExample = z.infer<typeof codeExampleSchema>;

// Complete concept content schema
export const conceptContentSchema = z.object({
  title: z.string().min(1).max(300),
  definition: z.string().min(1).optional(),
  simpleExplanation: z.string().optional(),
  technicalExplanation: z.string().optional(),
  prerequisites: z.array(z.string()).optional(),
  keyPoints: z.array(z.string()).optional(),
  // Examples as structured objects (backward compatible via union type)
  examples: z.union([z.array(z.string()), z.array(exampleSchema)]).optional(),
  applications: z.array(z.string()).optional(),
  advantages: z.array(z.string()).optional(),
  disadvantages: z.array(z.string()).optional(),
  limitations: z.array(z.string()).optional(),
  commonMistakes: z.array(z.string()).optional(),
  algorithm: z.string().optional(),
  pseudocode: z.string().optional(),
  codeExamples: z.array(codeExampleSchema).optional(),
  examAnswer: z.string().optional(),
  relatedTopics: z.array(z.string()).optional(),
  // AI should NOT generate references - these are added by the service layer
  // based on retrieved source chunks
  references: z.array(aiGeneratedReferenceSchema).optional(),
  // Diagrams: optional array of semantic diagram specifications
  diagrams: z.array(diagramDSLSchema).optional(),
});

export type ConceptContent = z.infer<typeof conceptContentSchema>;

// Database type for content
export interface Content {
  id: string;
  topic_id: string;
  course_id: string;
  content_data: ConceptContent;
  prompt_version: string | null;
  model_version: string | null;
  source_references: SourceReference[] | null;
  created_at: string;
  updated_at: string;
}

// API request for content generation
export const generateContentRequestSchema = z.object({
  includeExamples: z.boolean().optional().default(true),
  includeCode: z.boolean().optional().default(false),
});

export type GenerateContentRequest = z.infer<typeof generateContentRequestSchema>;

// API request for section regeneration
export const regenerateContentSectionSchema = z.object({
  section: z.enum([
    'definition',
    'simpleExplanation',
    'technicalExplanation',
    'examples',
    'algorithm',
    'examAnswer',
  ]),
});

export type RegenerateContentSectionRequest = z.infer<typeof regenerateContentSectionSchema>;

// API response for content
export interface GetContentResponse {
  content: {
    id: string;
    topicId: string;
    data: ConceptContent;
    promptVersion: string | null;
    modelVersion: string | null;
    createdAt: string;
    updatedAt: string;
  } | null;
}

// API response for generation status
export interface GenerateContentResponse {
  status: 'processing' | 'completed' | 'failed';
  contentId?: string;
  error?: string;
}
