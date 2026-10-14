-- Add document_type column to courses table
-- This allows persisting the classified document type (academic_syllabus, assignment_brief, etc.)

ALTER TABLE courses 
ADD COLUMN document_type text 
CHECK (document_type IN ('academic_syllabus', 'assignment_brief', 'exam_paper', 'course_material', 'unknown'));

-- Set a safe default for existing records (academic_syllabus for backward compatibility)
UPDATE courses 
SET document_type = 'academic_syllabus' 
WHERE document_type IS NULL;

-- Add comment
COMMENT ON COLUMN courses.document_type IS 'Type of document: academic_syllabus, assignment_brief, exam_paper, course_material, or unknown. NULL defaults to academic_syllabus for backward compatibility.';
