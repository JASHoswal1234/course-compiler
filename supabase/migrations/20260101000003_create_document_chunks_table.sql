-- Create document_chunks table
CREATE TABLE IF NOT EXISTS document_chunks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  document_id uuid NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
  content text NOT NULL,
  embedding extensions.vector(768),
  metadata jsonb NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_document_chunks_document_id ON document_chunks(document_id);
-- Note: IVFFlat index for embeddings should be created after ~1000 vectors are inserted
-- CREATE INDEX idx_document_chunks_embedding ON document_chunks USING ivfflat (embedding vector_cosine_ops) WITH (lists = 100);

-- Enable Row Level Security
ALTER TABLE document_chunks ENABLE ROW LEVEL SECURITY;

-- RLS Policies for document_chunks (inherit document ownership)
CREATE POLICY "Users can view chunks from their documents"
  ON document_chunks FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM documents
      JOIN courses ON courses.id = documents.course_id
      WHERE documents.id = document_chunks.document_id
      AND courses.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can create chunks for their documents"
  ON document_chunks FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM documents
      JOIN courses ON courses.id = documents.course_id
      WHERE documents.id = document_chunks.document_id
      AND courses.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can update chunks in their documents"
  ON document_chunks FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM documents
      JOIN courses ON courses.id = documents.course_id
      WHERE documents.id = document_chunks.document_id
      AND courses.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can delete chunks from their documents"
  ON document_chunks FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM documents
      JOIN courses ON courses.id = documents.course_id
      WHERE documents.id = document_chunks.document_id
      AND courses.user_id = auth.uid()
    )
  );
