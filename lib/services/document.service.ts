import { createClient } from '@/lib/supabase/server';
import type { Document } from '@/lib/schemas/document';
import { createAIProvider } from '@/lib/ai';
import { extractText, getDocumentProxy } from 'unpdf';

interface DocumentChunk {
  content: string;
  metadata: {
    page?: number;
    section?: string;
    startChar: number;
    endChar: number;
  };
}

export class DocumentService {
  /**
   * Chunk text into ~800 token pieces with 100 token overlap
   * Approximation: 1 token ≈ 0.75 words, so 800 tokens ≈ 600 words
   */
  private static chunkText(text: string, metadata: Record<string, unknown>): DocumentChunk[] {
    const CHUNK_SIZE = 600; // words (≈800 tokens)
    const OVERLAP = 75; // words (≈100 tokens)

    const words = text.split(/\s+/);
    const chunks: DocumentChunk[] = [];
    let startIdx = 0;

    while (startIdx < words.length) {
      const endIdx = Math.min(startIdx + CHUNK_SIZE, words.length);
      const chunkWords = words.slice(startIdx, endIdx);
      const chunkText = chunkWords.join(' ');

      chunks.push({
        content: chunkText,
        metadata: {
          page: metadata.pages as number | undefined,
          startChar: startIdx,
          endChar: endIdx,
        },
      });

      // Move forward by CHUNK_SIZE - OVERLAP
      startIdx += CHUNK_SIZE - OVERLAP;

      // Prevent infinite loop on small text
      if (endIdx === words.length) break;
    }

    return chunks;
  }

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
   * Extract text from PDF file using unpdf (works across all runtimes without workers)
   */
  static async extractTextFromPDF(buffer: Buffer): Promise<{
    text: string;
    pages: number;
    metadata: Record<string, unknown>;
  }> {
    try {
      // Use unpdf which is designed to work without workers
      const pdf = await getDocumentProxy(new Uint8Array(buffer));
      
      // Extract text from all pages (mergePages: false returns array of strings)
      const { totalPages, text: pageTexts } = await extractText(pdf, { mergePages: false });
      
      // pageTexts is string[] when mergePages is false
      const fullText = Array.isArray(pageTexts) ? pageTexts.join('\n\n') : String(pageTexts);

      return {
        text: fullText,
        pages: totalPages,
        metadata: {
          pages: totalPages,
          pageInfo: Array.isArray(pageTexts) ? pageTexts.map((text, idx) => ({
            num: idx + 1,
            text: text.substring(0, 500), // Store first 500 chars per page
          })) : [],
        },
      };
    } catch (error) {
      console.error('Error extracting PDF text:', {
        error: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined,
        bufferSize: buffer.length,
      });

      // Provide more specific error message
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      throw new Error(`Failed to extract text from PDF: ${errorMessage}`);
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
   * Process document: download, extract text, chunk, embed, update database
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
      console.log('Downloading file from storage:', document.storage_path);
      const buffer = await this.downloadFile(document.storage_path);
      console.log('Downloaded file, buffer size:', buffer.length, 'bytes');

      // Extract text
      console.log('Attempting PDF text extraction...');
      const { text, pages, metadata } = await this.extractTextFromPDF(buffer);
      console.log('PDF extraction successful:', { pages, textLength: text.length });

      // Check if extraction yielded any text
      if (!text || text.trim().length === 0) {
        await this.updateDocumentStatus(
          documentId,
          'failed',
          'PDF contains no extractable text. This may be a scanned document requiring OCR.'
        );
        throw new Error('No text extracted from PDF');
      }

      // Clear existing chunks for reprocessing
      const { error: deleteError } = await supabase
        .from('document_chunks')
        .delete()
        .eq('document_id', documentId);

      if (deleteError) {
        console.error('Error clearing existing chunks:', deleteError);
        // Continue anyway - insert will fail on conflict if any remain
      }

      // Chunk the text
      const chunks = this.chunkText(text, metadata);

      if (chunks.length === 0) {
        await this.updateDocumentStatus(
          documentId,
          'failed',
          'Failed to create chunks from extracted text'
        );
        throw new Error('No chunks created');
      }

      // Generate embeddings for all chunks
      const aiProvider = createAIProvider();
      const chunkTexts = chunks.map((c) => c.content);

      let embeddings: number[][] = [];
      try {
        const embedResponse = await aiProvider.embed?.({
          texts: chunkTexts,
        });

        if (!embedResponse || embedResponse.embeddings.length === 0) {
          console.warn('No embeddings generated - storing chunks without embeddings');
        } else {
          embeddings = embedResponse.embeddings;
          
          // Validate embedding dimensions match database schema (768)
          const EXPECTED_DIMENSION = 768;
          const actualDimension = embeddings[0]?.length;
          
          if (actualDimension && actualDimension !== EXPECTED_DIMENSION) {
            console.error('Embedding dimension mismatch:', {
              expected: EXPECTED_DIMENSION,
              actual: actualDimension,
              embeddingCount: embeddings.length,
              model: embedResponse.model,
            });
            throw new Error(
              `Embedding dimension mismatch: expected ${EXPECTED_DIMENSION} dimensions, got ${actualDimension}. ` +
              `Database schema uses vector(${EXPECTED_DIMENSION}). ` +
              `Check AI provider embedding configuration.`
            );
          }
          
          console.log('Embeddings generated:', {
            count: embeddings.length,
            dimension: actualDimension,
            model: embedResponse.model,
          });
        }
      } catch (embedError) {
        console.error('Error generating embeddings:', embedError);
        
        // Re-throw dimension mismatch errors - don't continue with wrong dimensions
        if (embedError instanceof Error && embedError.message.includes('dimension mismatch')) {
          throw embedError;
        }
        
        console.warn('Continuing without embeddings - chunks will use text search only');
      }

      // Insert chunks with embeddings
      const chunksToInsert = chunks.map((chunk, idx) => ({
        document_id: documentId,
        content: chunk.content,
        embedding: embeddings[idx] || null,
        metadata: chunk.metadata,
      }));

      const { error: insertError } = await supabase
        .from('document_chunks')
        .insert(chunksToInsert);

      if (insertError) {
        console.error('Error inserting chunks:', {
          message: insertError.message,
          code: insertError.code,
          details: insertError.details,
          hint: insertError.hint,
          documentId,
          chunkCount: chunksToInsert.length,
          embeddingCount: embeddings.length,
        });
        await this.updateDocumentStatus(
          documentId,
          'failed',
          `Failed to store document chunks: ${insertError.message}`
        );
        throw new Error(`Failed to insert chunks: ${insertError.message}`);
      }

      // Update document with extracted content and mark as completed
      return await this.updateDocumentContent(documentId, text, {
        ...metadata,
        chunks_count: chunks.length,
        embeddings_count: embeddings.length,
      });
    } catch (error) {
      // Update status to failed with detailed error message
      const errorMessage =
        error instanceof Error ? error.message : 'Unknown error during processing';
      
      console.error('Document processing failed:', {
        documentId,
        filename: document.filename,
        error: errorMessage,
        stack: error instanceof Error ? error.stack : undefined,
      });
      
      await this.updateDocumentStatus(documentId, 'failed', errorMessage);
      throw error;
    }
  }
}
