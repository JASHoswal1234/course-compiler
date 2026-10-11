import { z } from 'zod';

// Document status enum
export const documentStatusSchema = z.enum(['pending', 'processing', 'completed', 'failed']);
export type DocumentStatus = z.infer<typeof documentStatusSchema>;

// Database document type
export interface Document {
  id: string;
  course_id: string;
  filename: string;
  storage_path: string;
  mime_type: string;
  file_size: number;
  status: DocumentStatus;
  error_message: string | null;
  extracted_text: string | null;
  metadata: Record<string, unknown> | null;
  created_at: string;
  processed_at: string | null;
}

// Upload document validation
export const uploadDocumentSchema = z.object({
  file: z.instanceof(File),
  courseId: z.string().uuid('Invalid course ID'),
});

export type UploadDocumentRequest = z.infer<typeof uploadDocumentSchema>;

// Process document request
export const processDocumentSchema = z.object({
  documentId: z.string().uuid('Invalid document ID'),
});

export type ProcessDocumentRequest = z.infer<typeof processDocumentSchema>;

// File validation constants
export const MAX_FILE_SIZE = 50 * 1024 * 1024; // 50MB
export const ALLOWED_MIME_TYPES = [
  'application/pdf',
] as const;

export const ALLOWED_FILE_EXTENSIONS = [
  '.pdf',
] as const;

// File validation function
export function validateFile(file: File): { valid: boolean; error?: string } {
  if (file.size > MAX_FILE_SIZE) {
    return { valid: false, error: `File size must be less than ${MAX_FILE_SIZE / (1024 * 1024)}MB` };
  }

  if (!ALLOWED_MIME_TYPES.includes(file.type as typeof ALLOWED_MIME_TYPES[number])) {
    return { valid: false, error: 'Only PDF files are supported' };
  }

  const extension = file.name.toLowerCase().slice(file.name.lastIndexOf('.'));
  if (!ALLOWED_FILE_EXTENSIONS.includes(extension as typeof ALLOWED_FILE_EXTENSIONS[number])) {
    return { valid: false, error: 'Only PDF files are supported' };
  }

  return { valid: true };
}

// API response types
export interface UploadDocumentResponse {
  document: Document;
}

export interface GetDocumentResponse {
  document: Document;
}

export interface ListDocumentsResponse {
  documents: Document[];
}

export interface ProcessDocumentResponse {
  document: {
    id: string;
    status: DocumentStatus;
  };
}
