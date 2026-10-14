-- Update save_course_structure RPC to accept and persist document_type
-- This preserves document type classification across save/reload workflow

CREATE OR REPLACE FUNCTION save_course_structure(
  p_course_id UUID,
  p_units JSONB,
  p_document_type TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_unit JSONB;
  v_topic JSONB;
  v_unit_id UUID;
  v_unit_record RECORD;
  v_topic_record RECORD;
  v_units JSONB := '[]'::JSONB;
  v_topics JSONB := '[]'::JSONB;
BEGIN
  -- Verify user owns the course
  IF NOT EXISTS (
    SELECT 1 FROM courses
    WHERE id = p_course_id
    AND user_id = auth.uid()
  ) THEN
    RAISE EXCEPTION 'Course not found or access denied';
  END IF;

  -- Update document_type if provided
  IF p_document_type IS NOT NULL THEN
    UPDATE courses
    SET document_type = p_document_type,
        updated_at = now()
    WHERE id = p_course_id
    AND user_id = auth.uid();
  END IF;

  -- Delete existing structure (will cascade to topics and content)
  DELETE FROM units WHERE course_id = p_course_id;

  -- Insert units and topics
  FOR v_unit IN SELECT * FROM jsonb_array_elements(p_units)
  LOOP
    -- Insert unit and get the record
    INSERT INTO units (course_id, title, description, order_index)
    VALUES (
      p_course_id,
      v_unit->>'title',
      NULLIF(v_unit->>'description', ''),
      (v_unit->>'orderIndex')::INTEGER
    )
    RETURNING * INTO v_unit_record;

    v_unit_id := v_unit_record.id;

    -- Add unit to result
    v_units := v_units || to_jsonb(v_unit_record);

    -- Insert topics for this unit
    IF v_unit->'topics' IS NOT NULL THEN
      FOR v_topic IN SELECT * FROM jsonb_array_elements(v_unit->'topics')
      LOOP
        INSERT INTO topics (unit_id, course_id, title, description, order_index)
        VALUES (
          v_unit_id,
          p_course_id,
          v_topic->>'title',
          NULLIF(v_topic->>'description', ''),
          (v_topic->>'orderIndex')::INTEGER
        )
        RETURNING * INTO v_topic_record;

        -- Add topic to result
        v_topics := v_topics || to_jsonb(v_topic_record);
      END LOOP;
    END IF;
  END LOOP;

  -- Return result
  RETURN jsonb_build_object(
    'units', v_units,
    'topics', v_topics
  );
END;
$$;

-- Ensure execute permission is granted
-- Note: The 3-parameter signature supports both 2-arg and 3-arg calls via DEFAULT parameter
GRANT EXECUTE ON FUNCTION save_course_structure(UUID, JSONB, TEXT) TO authenticated;

COMMENT ON FUNCTION save_course_structure(UUID, JSONB, TEXT) IS 'Atomically save course structure (units and topics) and document type in a single transaction. Document type defaults to NULL (backward compatible).';
