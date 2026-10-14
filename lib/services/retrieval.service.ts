import { createClient } from '@/lib/supabase/server';
import { createAIProvider } from '@/lib/ai';

export interface RetrievedChunk {
  content: string;
  source: {
    documentId: string;
    filename: string;
    chunkId: string;
    page?: number;
    section?: string;
  };
  similarity: number;
}

export interface RetrievalContext {
  chunks: RetrievedChunk[];
  courseContext: {
    courseTitle: string;
    unitTitle: string;
    topicTitle: string;
    topicDescription?: string;
  };
}

export class RetrievalService {
  /**
   * Retrieve relevant document chunks for a topic
   */
  static async retrieveForTopic(
    topicId: string,
    options: {
      topK?: number;
      similarityThreshold?: number;
    } = {}
  ): Promise<RetrievalContext> {
    const { topK = 5, similarityThreshold = 0.7 } = options;
    const supabase = await createClient();

    // Get topic with course and unit context
    const { data: topic, error: topicError } = await supabase
      .from('topics')
      .select(
        `
        id,
        title,
        description,
        unit:units!inner(
          title,
          course:courses!inner(
            id,
            title
          )
        )
      `
      )
      .eq('id', topicId)
      .single();

    if (topicError || !topic) {
      throw new Error('Topic not found');
    }

    const courseId = (topic.unit as any).course.id;
    const courseTitle = (topic.unit as any).course.title;
    const unitTitle = (topic.unit as any).title;

    const courseContext = {
      courseTitle,
      unitTitle,
      topicTitle: topic.title,
      topicDescription: topic.description || undefined,
    };

    // Create query embedding from topic title and description
    const queryText = topic.description
      ? `${topic.title}. ${topic.description}`
      : topic.title;

    const aiProvider = createAIProvider();
    let embedResponse: any = null;
    
    try {
      embedResponse = await aiProvider.embed?.({
        texts: [queryText],
      });
      
      // Validate embedding dimensions match database schema (768)
      if (embedResponse && embedResponse.embeddings.length > 0) {
        const EXPECTED_DIMENSION = 768;
        const actualDimension = embedResponse.embeddings[0]?.length;
        
        if (actualDimension && actualDimension !== EXPECTED_DIMENSION) {
          console.error('Query embedding dimension mismatch:', {
            expected: EXPECTED_DIMENSION,
            actual: actualDimension,
            model: embedResponse.model,
          });
          // Fall back to text search rather than failing
          embedResponse = null;
        }
      }
    } catch (embedError) {
      console.error('Error generating query embedding:', embedError);
      // Fall back to text search
    }

    if (!embedResponse || embedResponse.embeddings.length === 0) {
      // Fallback: use text search instead
      console.log('Using text search fallback for retrieval');
      const textSearchChunks = await this.retrieveByTextSearch(courseId, queryText, topK);
      
      return {
        chunks: textSearchChunks,
        courseContext,
      };
    }

    const queryEmbedding = embedResponse.embeddings[0];

    // Retrieve relevant chunks using cosine similarity
    // Note: Supabase uses <=> operator for cosine distance (1 - similarity)
    const { data: chunks, error: chunksError } = await supabase.rpc(
      'match_document_chunks',
      {
        query_embedding: queryEmbedding,
        p_course_id: courseId,
        match_threshold: 1 - similarityThreshold, // Convert similarity to distance
        match_count: topK,
      }
    );

    if (chunksError) {
      console.error('Error retrieving chunks:', chunksError);
      // Fallback to text search on error
      console.log('Falling back to text search after vector search error');
      const textSearchChunks = await this.retrieveByTextSearch(courseId, queryText, topK);
      
      return {
        chunks: textSearchChunks,
        courseContext,
      };
    }

    // Transform database results to RetrievedChunk format
    const retrievedChunks: RetrievedChunk[] = (chunks || []).map((chunk: any) => ({
      content: chunk.content,
      source: {
        documentId: chunk.document_id,
        filename: chunk.filename,
        chunkId: chunk.chunk_id,
        page: chunk.metadata?.page,
        section: chunk.metadata?.section,
      },
      similarity: 1 - chunk.similarity, // Convert distance back to similarity
    }));

    return {
      chunks: retrievedChunks,
      courseContext,
    };
  }

  /**
   * Retrieve chunks by simple text search (fallback when embeddings not available)
   */
  static async retrieveByTextSearch(
    courseId: string,
    searchQuery: string,
    limit: number = 5
  ): Promise<RetrievedChunk[]> {
    const supabase = await createClient();

    const { data: chunks, error } = await supabase
      .from('document_chunks')
      .select(
        `
        id,
        content,
        metadata,
        document:documents!inner(
          id,
          filename,
          course_id
        )
      `
      )
      .eq('documents.course_id', courseId)
      .textSearch('content', searchQuery, {
        type: 'websearch',
        config: 'english',
      })
      .limit(limit);

    if (error || !chunks) {
      return [];
    }

    return chunks.map((chunk: any) => ({
      content: chunk.content,
      source: {
        documentId: chunk.document.id,
        filename: chunk.document.filename,
        chunkId: chunk.id,
        page: chunk.metadata?.page,
        section: chunk.metadata?.section,
      },
      similarity: 0.5, // Placeholder similarity for text search
    }));
  }
}
