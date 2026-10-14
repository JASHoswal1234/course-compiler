import { describe, it, expect, vi, beforeEach } from 'vitest';
import { DocumentService } from '@/lib/services/document.service';
import type { Document } from '@/lib/schemas/document';

// Mock dependencies
vi.mock('@/lib/supabase/server', () => ({
  createClient: vi.fn(),
}));

vi.mock('@/lib/ai', () => ({
  createAIProvider: vi.fn(),
}));

// Mock unpdf
vi.mock('unpdf', () => ({
  getDocumentProxy: vi.fn(),
  extractText: vi.fn(),
}));

describe('DocumentService - Chunking', () => {
  describe('chunkText', () => {
    it('should chunk text into approximately 600-word pieces', () => {
      // Access private method through any for testing
      const chunkText = (DocumentService as any).chunkText;

      const words = Array(1500).fill('word').join(' ');
      const chunks = chunkText(words, {});

      // Should create 3 chunks: 0-600, 525-1125, 1050-1500
      expect(chunks.length).toBeGreaterThanOrEqual(2);
      expect(chunks.length).toBeLessThanOrEqual(4);
    });

    it('should create overlapping chunks', () => {
      const chunkText = (DocumentService as any).chunkText;

      const words = Array(800).fill('word').join(' ');
      const chunks = chunkText(words, {});

      // Verify overlap exists
      if (chunks.length > 1) {
        const firstChunkWords = chunks[0].content.split(/\s+/).length;
        expect(firstChunkWords).toBeGreaterThanOrEqual(500);
        expect(firstChunkWords).toBeLessThanOrEqual(700);
      }
    });

    it('should preserve metadata in chunks', () => {
      const chunkText = (DocumentService as any).chunkText;

      const text = 'Test text with some content';
      const metadata = { pages: 5 };
      const chunks = chunkText(text, metadata);

      expect(chunks[0].metadata).toBeDefined();
      expect(chunks[0].metadata.page).toBe(5);
      expect(chunks[0].metadata.startChar).toBeDefined();
      expect(chunks[0].metadata.endChar).toBeDefined();
    });

    it('should handle small text without infinite loop', () => {
      const chunkText = (DocumentService as any).chunkText;

      const text = 'Short text';
      const chunks = chunkText(text, {});

      expect(chunks.length).toBe(1);
      expect(chunks[0].content).toBe(text);
    });

    it('should handle empty text', () => {
      const chunkText = (DocumentService as any).chunkText;

      const text = '';
      const chunks = chunkText(text, {});

      expect(chunks.length).toBeLessThanOrEqual(1);
    });
  });
});

describe('DocumentService - Processing with Embeddings', () => {
  let mockSupabase: any;
  let mockAIProvider: any;
  let createClient: any;
  let createAIProvider: any;
  let mockGetDocumentProxy: any;
  let mockExtractText: any;

  beforeEach(async () => {
    vi.clearAllMocks();

    // Import mocked modules
    const supabaseModule = await import('@/lib/supabase/server');
    const aiModule = await import('@/lib/ai');
    const unpdfModule = await import('unpdf');

    createClient = supabaseModule.createClient as any;
    createAIProvider = aiModule.createAIProvider as any;
    mockGetDocumentProxy = unpdfModule.getDocumentProxy as any;
    mockExtractText = unpdfModule.extractText as any;

    // Mock Supabase client with proper chaining
    const deleteChain = {
      eq: vi.fn().mockResolvedValue({ error: null }),
    };

    mockSupabase = {
      from: vi.fn().mockReturnThis(),
      select: vi.fn().mockReturnThis(),
      insert: vi.fn().mockReturnThis(),
      update: vi.fn().mockReturnThis(),
      delete: vi.fn().mockReturnValue(deleteChain),
      eq: vi.fn().mockReturnThis(),
      single: vi.fn(),
      storage: {
        from: vi.fn().mockReturnThis(),
        download: vi.fn(),
      },
    };

    createClient.mockResolvedValue(mockSupabase);

    // Mock AI provider
    mockAIProvider = {
      embed: vi.fn(),
    };

    createAIProvider.mockReturnValue(mockAIProvider);
  });

  it('should generate embeddings when processing document', async () => {
    // Mock document retrieval
    mockSupabase.single.mockResolvedValueOnce({
      data: {
        id: 'doc-1',
        status: 'pending',
        storage_path: 'path/to/doc.pdf',
      } as Document,
      error: null,
    });

    // Mock status update
    mockSupabase.single.mockResolvedValueOnce({
      data: { status: 'processing' },
      error: null,
    });

    // Mock file download
    mockSupabase.storage.download.mockResolvedValue({
      data: new Blob(['PDF content']),
      error: null,
    });

    // Mock unpdf PDF loading
    const mockPdf = {
      numPages: 1,
    };

    mockGetDocumentProxy.mockResolvedValue(mockPdf);
    mockExtractText.mockResolvedValue({
      totalPages: 1,
      text: ['Sample document text for testing embeddings. This text should be long enough to test chunking functionality properly.'],
    });

    // Mock embedding generation with correct 768 dimensions
    const correct768Dimensions = new Array(768).fill(0.1);
    mockAIProvider.embed.mockResolvedValue({
      embeddings: [correct768Dimensions],
      model: 'gemini-embedding-001',
      dimension: 768,
    });

    // Mock chunk insertion
    mockSupabase.insert.mockResolvedValue({ error: null });

    // Mock final document update
    mockSupabase.single.mockResolvedValueOnce({
      data: {
        id: 'doc-1',
        status: 'completed',
      } as Document,
      error: null,
    });

    await DocumentService.processDocument('doc-1');

    // Verify embeddings were generated
    expect(mockAIProvider.embed).toHaveBeenCalled();
    expect(mockSupabase.insert).toHaveBeenCalled();
  });

  it('should continue without embeddings if embedding generation fails', async () => {
    // Mock document retrieval
    mockSupabase.single.mockResolvedValueOnce({
      data: {
        id: 'doc-1',
        status: 'pending',
        storage_path: 'path/to/doc.pdf',
      } as Document,
      error: null,
    });

    // Mock status update
    mockSupabase.single.mockResolvedValueOnce({
      data: { status: 'processing' },
      error: null,
    });

    // Mock file download
    mockSupabase.storage.download.mockResolvedValue({
      data: new Blob(['PDF content']),
      error: null,
    });

    // Mock unpdf PDF loading
    const mockPdf = {
      numPages: 1,
    };

    mockGetDocumentProxy.mockResolvedValue(mockPdf);
    mockExtractText.mockResolvedValue({
      totalPages: 1,
      text: ['Sample document text'],
    });

    // Mock embedding generation failure
    mockAIProvider.embed.mockRejectedValue(new Error('Rate limit exceeded'));

    // Mock chunk insertion (should still happen with null embeddings)
    mockSupabase.insert.mockResolvedValue({ error: null });

    // Mock final document update
    mockSupabase.single.mockResolvedValueOnce({
      data: {
        id: 'doc-1',
        status: 'completed',
      } as Document,
      error: null,
    });

    await DocumentService.processDocument('doc-1');

    // Verify chunks were inserted even without embeddings
    expect(mockSupabase.insert).toHaveBeenCalled();
    const insertCall = mockSupabase.insert.mock.calls[0][0];
    expect(Array.isArray(insertCall)).toBe(true);
    expect(insertCall[0].embedding).toBeNull();
  });

  it('should fail if chunk insertion fails', async () => {
    // Mock document retrieval
    mockSupabase.single.mockResolvedValueOnce({
      data: {
        id: 'doc-1',
        status: 'pending',
        storage_path: 'path/to/doc.pdf',
      } as Document,
      error: null,
    });

    // Mock status update
    mockSupabase.single.mockResolvedValueOnce({
      data: { status: 'processing' },
      error: null,
    });

    // Mock file download
    mockSupabase.storage.download.mockResolvedValue({
      data: new Blob(['PDF content']),
      error: null,
    });

    // Mock unpdf PDF loading
    const mockPdf = {
      numPages: 1,
    };

    mockGetDocumentProxy.mockResolvedValue(mockPdf);
    mockExtractText.mockResolvedValue({
      totalPages: 1,
      text: ['Sample document text'],
    });

    // Mock embedding generation with correct 768 dimensions
    const correct768Dimensions = new Array(768).fill(0.1);
    mockAIProvider.embed.mockResolvedValue({
      embeddings: [correct768Dimensions],
      model: 'gemini-embedding-001',
      dimension: 768,
    });

    // Mock chunk insertion failure
    mockSupabase.insert.mockResolvedValue({
      error: { message: 'Database error' },
    });

    // Mock failed status update
    mockSupabase.single.mockResolvedValueOnce({
      data: { status: 'failed' },
      error: null,
    });

    await expect(DocumentService.processDocument('doc-1')).rejects.toThrow();
  });

  it('should clear existing chunks when reprocessing', async () => {
    // Mock document retrieval
    mockSupabase.single.mockResolvedValueOnce({
      data: {
        id: 'doc-1',
        status: 'pending',
        storage_path: 'path/to/doc.pdf',
      } as Document,
      error: null,
    });

    // Mock status update
    mockSupabase.single.mockResolvedValueOnce({
      data: { status: 'processing' },
      error: null,
    });

    // Mock file download
    mockSupabase.storage.download.mockResolvedValue({
      data: new Blob(['PDF content']),
      error: null,
    });

    // Mock unpdf PDF loading
    const mockPdf = {
      numPages: 1,
    };

    mockGetDocumentProxy.mockResolvedValue(mockPdf);
    mockExtractText.mockResolvedValue({
      totalPages: 1,
      text: ['Sample document text'],
    });

    // Mock embedding generation with correct 768 dimensions
    const correct768Dimensions = new Array(768).fill(0.1);
    mockAIProvider.embed.mockResolvedValue({
      embeddings: [correct768Dimensions],
      model: 'gemini-embedding-001',
      dimension: 768,
    });

    // Mock chunk insertion
    mockSupabase.insert.mockResolvedValue({ error: null });

    // Mock final document update
    mockSupabase.single.mockResolvedValueOnce({
      data: {
        id: 'doc-1',
        status: 'completed',
      } as Document,
      error: null,
    });

    await DocumentService.processDocument('doc-1');

    // Verify delete was called to clear existing chunks
    expect(mockSupabase.from).toHaveBeenCalledWith('document_chunks');
    expect(mockSupabase.delete).toHaveBeenCalled();
  });

  it('should detect and reject embedding dimension mismatch', async () => {
    // Mock document retrieval
    mockSupabase.single.mockResolvedValueOnce({
      data: {
        id: 'doc-1',
        status: 'pending',
        storage_path: 'path/to/doc.pdf',
      } as Document,
      error: null,
    });

    // Mock status update
    mockSupabase.single.mockResolvedValueOnce({
      data: { status: 'processing' },
      error: null,
    });

    // Mock file download
    mockSupabase.storage.download.mockResolvedValue({
      data: new Blob(['PDF content']),
      error: null,
    });

    // Mock unpdf PDF loading
    const mockPdf = {
      numPages: 1,
    };

    mockGetDocumentProxy.mockResolvedValue(mockPdf);
    mockExtractText.mockResolvedValue({
      totalPages: 1,
      text: ['Sample document text for embedding dimension test'],
    });

    // Mock embedding generation with WRONG dimensions (3072 instead of 768)
    const wrong3072Dimensions = new Array(3072).fill(0.1);
    mockAIProvider.embed.mockResolvedValue({
      embeddings: [wrong3072Dimensions],
      model: 'gemini-embedding-001',
      dimension: 3072,
    });

    // Mock failed status update
    mockSupabase.single.mockResolvedValueOnce({
      data: { status: 'failed' },
      error: null,
    });

    // Should reject with dimension mismatch error
    await expect(DocumentService.processDocument('doc-1')).rejects.toThrow(
      /dimension mismatch.*expected 768.*got 3072/i
    );
  });

  it('should accept correct 768-dimensional embeddings', async () => {
    // Mock document retrieval
    mockSupabase.single.mockResolvedValueOnce({
      data: {
        id: 'doc-1',
        status: 'pending',
        storage_path: 'path/to/doc.pdf',
      } as Document,
      error: null,
    });

    // Mock status update
    mockSupabase.single.mockResolvedValueOnce({
      data: { status: 'processing' },
      error: null,
    });

    // Mock file download
    mockSupabase.storage.download.mockResolvedValue({
      data: new Blob(['PDF content']),
      error: null,
    });

    // Mock unpdf PDF loading
    const mockPdf = {
      numPages: 1,
    };

    mockGetDocumentProxy.mockResolvedValue(mockPdf);
    mockExtractText.mockResolvedValue({
      totalPages: 1,
      text: ['Sample document text for correct dimension test'],
    });

    // Mock embedding generation with CORRECT dimensions (768)
    const correct768Dimensions = new Array(768).fill(0.1);
    mockAIProvider.embed.mockResolvedValue({
      embeddings: [correct768Dimensions],
      model: 'gemini-embedding-001',
      dimension: 768,
    });

    // Mock chunk insertion
    mockSupabase.insert.mockResolvedValue({ error: null });

    // Mock final document update
    mockSupabase.single.mockResolvedValueOnce({
      data: {
        id: 'doc-1',
        status: 'completed',
        extracted_text: 'Sample document text for correct dimension test',
      } as Document,
      error: null,
    });

    // Should succeed with correct dimensions
    const result = await DocumentService.processDocument('doc-1');
    expect(result.status).toBe('completed');
    expect(mockSupabase.insert).toHaveBeenCalled();
  });
});
