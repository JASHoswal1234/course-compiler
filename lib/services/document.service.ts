import { createClient } from '@/lib/supabase/server';
import type { Document } from '@/lib/schemas/document';
import * as pdfParse from 'pdf-parse';

export class DocumentService {
  /**
   * Get all documents for a course
   */
  static async listDocuments(courseId: string): Promise<Document[]> {
    const supabase = await createClient();

    const { data, error } = await supabase
      .from('documents')
      .select('*')
      .eq('course_id', courseId)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error listing documents:', error);
      throw new Error('Failed to fetch documents');
    }

    return data as Document[];
  }

  /**
   * Get a single document by ID
   */
  static async getDocument(documentId: string): Promise<Document | null> {
    const supabase = await createClient();

    const { data, error } = await supabase
      .from('documents')
      .select('*')
      .eq('id', documentId)
      .single();

    if (error) {
      if (error.code === 'PGRST116') {
        // Not found
        return null;
      }
      console.error('Error fetching document:', error);
      throw new Error('Failed to fetch document');
    }

    return data as Document;
  }

  /**
   * Create document metadata record
   */
  static async createDocument(
    courseId: string,
    filename: string,
    storagePath: string,
    mimeType: string,
    fileSize: number
  ): Promise<Document> {
    const supabase = await createClient();

    const { data: document, error } = await supabase
      .from('documents')
      .insert({
        course_id: courseId,
        filename,
        storage_path: storagePath,
        mime_type: mimeType,
        file_size: fileSize,
        status: 'pending',
      })
      .select()
      .single();

    if (error) {
      console.error('Error creating document:', error);
      throw new Error('Failed to create document record');
    }

    return document as Document;
  }

  /**
   * Update document status
   */
  static async updateDocumentStatus(
    documentId: string,
    status: 'pending' | 'processing' | 'completed' | 'failed',
    errorMessage?: string
  ): Promise<Document> {
    const supabase = await createClient();

    const updateData: Record<string, unknown> = { status };
    if (status === 'completed' || status === 'failed') {
      updateData.processed_at = new Date().toISOString();
    }
    if (errorMessage !== undefined) {
      updateData.error_message = errorMessage;
    }

    const { data: document, error } = await supabase
      .from('documents')
      .update(updateData)
      .eq('id', documentId)
      .select()
      .single();

    if (error) {
      console.error('Error updating document status:', error);
      throw new Error('Failed to update document status');
    }

    return document as Document;
  }

  /**
   * Delete a document and its storage file
   */
  static async deleteDocument(documentId: string, storagePath: string): Promise<void> {
    const supabase = await createClient();

    // Delete from storage first
    const { error: storageError } = await supabase.storage
      .from('course-documents')
      .remove([storagePath]);

    if (storageError) {
      console.error('Error deleting document from storage:', storageError);
      // Continue to delete database record even if storage deletion fails
    }

    // Delete database record
    const { error } = await supabase
      .from('documents')
      .delete()
      .eq('id', documentId);

    if (error) {
      console.error('Error deleting document:', error);
      throw new Error('Failed to delete document');
    }
  }

  /**
   * Upload file to Supabase Storage
   */
  static async uploadFile(
    courseId: string,
    file: File,
    userId: string
  ): Promise<{ path: string; error?: string }> {
    const supabase = await createClient();

    // Generate unique file path: userId/courseId/timestamp-filename
    const timestamp = Date.now();
    const sanitizedFilename = file.name.replace(/[^a-zA-Z0-9.-]/g, '_');
    const path = `${userId}/${courseId}/${timestamp}-${sanitizedFilename}`;

    const { error } = await supabase.storage
      .from('course-documents')
      .upload(path, file, {
        cacheControl: '3600',
        upsert: false,
      });

    if (error) {
      console.error('Error uploading file:', error);
      return { path: '', error: error.message };
    }

    return { path };
  }

  /**
   * Get signed URL for document download
   */
  static async getSignedUrl(storagePath: string, expiresIn: number = 3600): Promise<string> {
    const supabase = await createClient();

    const { data, error } = await supabase.storage
      .from('course-documents')
      .createSignedUrl(storagePath, expiresIn);

    if (error) {
      console.error('Error creating signed URL:', error);
      throw new Error('Failed to generate download URL');
    }

    return data.signedUrl;
  }

  /**
   * Download file from storage
   */
  static async downloadFile(storagePath: string): Promise<Buffer> {
    const supabase = await createClient();

    const { data, error } = await supabase.storage
      .from('course-documents')
      .download(storagePath);

    if (error) {
      console.error('Error downloading file:', error);
      throw new Error('Failed to download file');
    }

    return Buffer.from(await data.arrayBuffer());
  }

  /**
   * Extract text from PDF file
   */
  static async extractTextFromPDF(buffer: Buffer): Promise<{
    text: string;
    pages: number;
    metadata: Record<string, unknown>;
  }> {
    try {
      const data = await (pdfParse as any).default(buffer);

      return {
        text: data.text,
        pages: data.numpages,
        metadata: {
          pages: data.numpages,
          info: data.info || {},
        },
      };
    } catch (error) {
      console.error('Error extracting PDF text:', error);
      throw new Error('Failed to extract text from PDF');
    }
  }

  /**
   * Update document with extracted text and metadata
   */
  static async updateDocumentContent(
    documentId: string,
    extractedText: string,
    metadata: Record<string, unknown>
  ): Promise<Document> {
    const supabase = await createClient();

    const { data: document, error } = await supabase
      .from('documents')
      .update({
        extracted_text: extractedText,
        metadata,
        status: 'completed',
        processed_at: new Date().toISOString(),
      })
      .eq('id', documentId)
      .select()
      .single();

    if (error) {
      console.error('Error updating document content:', error);
      throw new Error('Failed to update document content');
    }

    return document as Document;
  }

  /**
   * Process document: download, extract text, update database
   */
  static async processDocument(documentId: string): Promise<Document> {
    const supabase = await createClient();

    // Get document
    const document = await this.getDocument(documentId);
    if (!document) {
      throw new Error('Document not found');
    }

    // Check if already processed
    if (document.status === 'completed') {
      return document;
    }

    try {
      // Update status to processing
      await this.updateDocumentStatus(documentId, 'processing');

      // Download file
      const buffer = await this.downloadFile(document.storage_path);

      // Extract text
      const { text, pages, metadata } = await this.extractTextFromPDF(buffer);

      // Check if extraction yielded any text
      if (!text || text.trim().length === 0) {
        await this.updateDocumentStatus(
          documentId,
          'failed',
          'PDF contains no extractable text. This may be a scanned document requiring OCR.'
        );
        throw new Error('No text extracted from PDF');
      }

      // Update document with extracted content
      return await this.updateDocumentContent(documentId, text, metadata);
    } catch (error) {
      // Update status to failed
      const errorMessage =
        error instanceof Error ? error.message : 'Unknown error during processing';
      await this.updateDocumentStatus(documentId, 'failed', errorMessage);
      throw error;
    }
  }
}
