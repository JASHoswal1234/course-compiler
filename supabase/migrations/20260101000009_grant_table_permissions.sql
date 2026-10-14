-- Grant table-level permissions to authenticated role
-- These grants are required in addition to RLS policies
-- PostgreSQL requires BOTH table grants AND RLS policies:
-- - Table grants control whether users can access the table at all
-- - RLS policies control which specific rows users can see/modify

-- Courses table
GRANT SELECT, INSERT, UPDATE, DELETE ON courses TO authenticated;

-- Documents table
GRANT SELECT, INSERT, UPDATE, DELETE ON documents TO authenticated;

-- Document chunks table
GRANT SELECT, INSERT, UPDATE, DELETE ON document_chunks TO authenticated;

-- Units table
GRANT SELECT, INSERT, UPDATE, DELETE ON units TO authenticated;

-- Topics table
GRANT SELECT, INSERT, UPDATE, DELETE ON topics TO authenticated;

-- Content table
GRANT SELECT, INSERT, UPDATE, DELETE ON content TO authenticated;
