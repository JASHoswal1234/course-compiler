import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { SyllabusService } from '@/lib/services/syllabus.service';
import { createTopicSchema } from '@/lib/schemas/syllabus';

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ unitId: string }> }
) {
  try {
    const { unitId } = await params;

    // Get authenticated user
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: { code: 'UNAUTHORIZED', message: 'Authentication required' } },
        { status: 401 }
      );
    }

    // Verify unit exists and user owns the course
    const { data: unit, error: unitError } = await supabase
      .from('units')
      .select('course_id')
      .eq('id', unitId)
      .single();

    if (unitError || !unit) {
      return NextResponse.json(
        { error: { code: 'NOT_FOUND', message: 'Unit not found' } },
        { status: 404 }
      );
    }

    // Parse request body
    const body = await request.json();
    const validation = createTopicSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        {
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Invalid request body',
            details: validation.error.issues,
          },
        },
        { status: 400 }
      );
    }

    // Create topic
    const topic = await SyllabusService.createTopic(
      unitId,
      unit.course_id,
      validation.data
    );

    return NextResponse.json(
      {
        topic: {
          id: topic.id,
          unitId: topic.unit_id,
          title: topic.title,
          description: topic.description,
          orderIndex: topic.order_index,
          createdAt: topic.created_at,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('Error creating topic:', error);
    return NextResponse.json(
      {
        error: {
          code: 'INTERNAL_ERROR',
          message: 'An unexpected error occurred',
        },
      },
      { status: 500 }
    );
  }
}
