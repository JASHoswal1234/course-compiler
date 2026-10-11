-- Create topics table
CREATE TABLE IF NOT EXISTS topics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  unit_id UUID NOT NULL REFERENCES units(id) ON DELETE CASCADE,
  course_id UUID NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  order_index INTEGER NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(unit_id, order_index)
);

-- Create indexes
CREATE INDEX idx_topics_unit_id ON topics(unit_id);
CREATE INDEX idx_topics_course_id ON topics(course_id);
CREATE INDEX idx_topics_unit_order ON topics(unit_id, order_index);

-- Enable RLS
ALTER TABLE topics ENABLE ROW LEVEL SECURITY;

-- RLS Policies: Users can view topics from their own courses
CREATE POLICY "Users can view topics from their courses"
  ON topics FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM courses
      WHERE courses.id = topics.course_id
      AND courses.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can insert topics to their courses"
  ON topics FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM courses
      WHERE courses.id = topics.course_id
      AND courses.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can update topics in their courses"
  ON topics FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM courses
      WHERE courses.id = topics.course_id
      AND courses.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can delete topics from their courses"
  ON topics FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM courses
      WHERE courses.id = topics.course_id
      AND courses.user_id = auth.uid()
    )
  );

-- Create updated_at trigger
CREATE OR REPLACE FUNCTION update_topics_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER topics_updated_at
  BEFORE UPDATE ON topics
  FOR EACH ROW
  EXECUTE FUNCTION update_topics_updated_at();
