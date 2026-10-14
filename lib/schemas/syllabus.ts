import { z } from 'zod';

/**
 * Syllabus extraction schema
 * Used for AI-powered syllabus parsing
 */

// Document type classification
export const documentTypeSchema = z.enum([
  'academic_syllabus',
  'assignment_brief',
  'exam_paper',
  'course_material',
  'unknown',
]);

export type DocumentType = z.infer<typeof documentTypeSchema>;

// Document classification result
export const documentClassificationSchema = z.object({
  documentType: documentTypeSchema,
  confidence: z.enum(['high', 'medium', 'low']),
  reasoning: z.string().optional(),
});

export type DocumentClassification = z.infer<typeof documentClassificationSchema>;

// Topic schema
export const extractedTopicSchema = z.object({
  title: z.string().min(1).max(200),
  description: z.string().optional(),
});

export type ExtractedTopic = z.infer<typeof extractedTopicSchema>;

// Unit schema
export const extractedUnitSchema = z.object({
  title: z.string().min(1).max(200),
  description: z.string().optional(),
  topics: z.array(extractedTopicSchema).min(1),
});

export type ExtractedUnit = z.infer<typeof extractedUnitSchema>;

// Full syllabus structure with classification
export const extractedSyllabusSchema = z.object({
  documentType: documentTypeSchema,
  courseTitle: z.string().min(1).max(200).optional(),
  courseDescription: z.string().optional(),
  units: z.array(extractedUnitSchema).min(1),
});

export type ExtractedSyllabus = z.infer<typeof extractedSyllabusSchema>;

// Database types for units and topics
export interface Unit {
  id: string;
  course_id: string;
  title: string;
  description: string | null;
  order_index: number;
  created_at: string;
  updated_at: string;
}

export interface Topic {
  id: string;
  unit_id: string;
  course_id: string;
  title: string;
  description: string | null;
  order_index: number;
  created_at: string;
  updated_at: string;
}

// Unit creation/update schemas
export const createUnitSchema = z.object({
  title: z.string().min(1).max(200),
  description: z.string().optional(),
  order_index: z.number().int().min(0),
});

export type CreateUnitRequest = z.infer<typeof createUnitSchema>;

export const updateUnitSchema = z.object({
  title: z.string().min(1).max(200).optional(),
  description: z.string().nullable().optional(),
  order_index: z.number().int().min(0).optional(),
});

export type UpdateUnitRequest = z.infer<typeof updateUnitSchema>;

// Topic creation/update schemas
export const createTopicSchema = z.object({
  title: z.string().min(1).max(200),
  description: z.string().optional(),
  order_index: z.number().int().min(0),
});

export type CreateTopicRequest = z.infer<typeof createTopicSchema>;

export const updateTopicSchema = z.object({
  title: z.string().min(1).max(200).optional(),
  description: z.string().nullable().optional(),
  order_index: z.number().int().min(0).optional(),
});

export type UpdateTopicRequest = z.infer<typeof updateTopicSchema>;

// API request for parsing syllabus
export const parseSyllabusRequestSchema = z.object({
  documentIds: z.array(z.string().uuid()).optional(),
});

export type ParseSyllabusRequest = z.infer<typeof parseSyllabusRequestSchema>;
