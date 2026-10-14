-- Create content table for AI-generated structured content
CREATE TABLE IF NOT EXISTS content (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  topic_id uuid NOT NULL REFERENCES topics(id) ON DELETE CASCADE,
  course_id uuid NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  content_data jsonb NOT NULL,
  prompt_version text,
  model_version text,
  source_references jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_content_topic_id ON content(topic_id);
CREATE INDEX IF NOT EXISTS idx_content_course_id ON content(course_id);

-- Add unique constraint: one content per topic
CREATE UNIQUE INDEX IF NOT EXISTS idx_content_unique_topic ON content(topic_id);

-- Enable Row Level Security
ALTER TABLE content ENABLE ROW LEVEL SECURITY;

-- RLS Policies for content (inherit course ownership)
CREATE POLICY "Users can view content from their courses"
  ON content FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM courses
      WHERE courses.id = content.course_id
      AND courses.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can create content for their courses"
  ON content FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM courses
      WHERE courses.id = content.course_id
      AND courses.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can update content in their courses"
  ON content FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM courses
      WHERE courses.id = content.course_id
      AND courses.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can delete content from their courses"
  ON content FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM courses
      WHERE courses.id = content.course_id
      AND courses.user_id = auth.uid()
    )
  );

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_content_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to auto-update updated_at
CREATE TRIGGER update_content_timestamp
  BEFORE UPDATE ON content
  FOR EACH ROW
  EXECUTE FUNCTION update_content_updated_at();
