-- Create units table
CREATE TABLE IF NOT EXISTS units (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id UUID NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  order_index INTEGER NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(course_id, order_index)
);

-- Create indexes
CREATE INDEX idx_units_course_id ON units(course_id);
CREATE INDEX idx_units_course_order ON units(course_id, order_index);

-- Enable RLS
ALTER TABLE units ENABLE ROW LEVEL SECURITY;

-- RLS Policies: Users can view units from their own courses
CREATE POLICY "Users can view units from their courses"
  ON units FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM courses
      WHERE courses.id = units.course_id
      AND courses.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can insert units to their courses"
  ON units FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM courses
      WHERE courses.id = units.course_id
      AND courses.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can update units in their courses"
  ON units FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM courses
      WHERE courses.id = units.course_id
      AND courses.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can delete units from their courses"
  ON units FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM courses
      WHERE courses.id = units.course_id
      AND courses.user_id = auth.uid()
    )
  );

-- Create updated_at trigger
CREATE OR REPLACE FUNCTION update_units_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER units_updated_at
  BEFORE UPDATE ON units
  FOR EACH ROW
  EXECUTE FUNCTION update_units_updated_at();
