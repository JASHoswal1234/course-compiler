-- Create documents table
CREATE TABLE IF NOT EXISTS documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id uuid NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  filename text NOT NULL,
  storage_path text NOT NULL UNIQUE,
  mime_type text NOT NULL,
  file_size integer NOT NULL CHECK (file_size > 0),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'completed', 'failed')),
  error_message text,
  extracted_text text,
  metadata jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  processed_at timestamptz
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_documents_course_id ON documents(course_id);
CREATE INDEX IF NOT EXISTS idx_documents_status ON documents(status);

-- Enable Row Level Security
ALTER TABLE documents ENABLE ROW LEVEL SECURITY;

-- RLS Policies for documents (inherit course ownership)
CREATE POLICY "Users can view documents from their courses"
  ON documents FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM courses
      WHERE courses.id = documents.course_id
      AND courses.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can create documents in their courses"
  ON documents FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM courses
      WHERE courses.id = documents.course_id
      AND courses.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can update documents in their courses"
  ON documents FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM courses
      WHERE courses.id = documents.course_id
      AND courses.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can delete documents from their courses"
  ON documents FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM courses
      WHERE courses.id = documents.course_id
      AND courses.user_id = auth.uid()
    )
  );
