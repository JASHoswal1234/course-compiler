-- Create RPC function for atomic structure saving
-- This ensures all units and topics are saved in a single transaction
CREATE OR REPLACE FUNCTION save_course_structure(
  p_course_id UUID,
  p_units JSONB
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_unit JSONB;
  v_topic JSONB;
  v_unit_id UUID;
  v_result JSONB;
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

  -- Delete existing structure (will cascade to topics)
  DELETE FROM units WHERE course_id = p_course_id;

  -- Insert units and topics
  FOR v_unit IN SELECT * FROM jsonb_array_elements(p_units)
  LOOP
    -- Insert unit
    INSERT INTO units (course_id, title, description, order_index)
    VALUES (
      p_course_id,
      v_unit->>'title',
      NULLIF(v_unit->>'description', ''),
      (v_unit->>'orderIndex')::INTEGER
    )
    RETURNING id, title, description, order_index, created_at, updated_at
    INTO v_unit_id, v_result;

    -- Add unit to result
    v_units := v_units || to_jsonb(v_result);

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
        RETURNING id, unit_id, course_id, title, description, order_index, created_at, updated_at
        INTO v_result;

        -- Add topic to result
        v_topics := v_topics || to_jsonb(v_result);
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

-- Grant execute permission to authenticated users
GRANT EXECUTE ON FUNCTION save_course_structure(UUID, JSONB) TO authenticated;

COMMENT ON FUNCTION save_course_structure IS 'Atomically save course structure (units and topics) in a single transaction';
