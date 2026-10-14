import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { CourseService } from '@/lib/services/course.service';
import { SyllabusService } from '@/lib/services/syllabus.service';
import { extractedSyllabusSchema } from '@/lib/schemas/syllabus';

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ courseId: string }> }
) {
  try {
    const { courseId } = await params;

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

    // Verify course exists and user owns it
    const course = await CourseService.getCourse(courseId);
    if (!course) {
      return NextResponse.json(
        { error: { code: 'NOT_FOUND', message: 'Course not found' } },
        { status: 404 }
      );
    }

    // Parse and validate request body
    const body = await request.json();
    const validation = extractedSyllabusSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        {
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Invalid structure data',
            details: validation.error.issues,
          },
        },
        { status: 400 }
      );
    }

    // Save structure atomically via RPC
    const { units, topics } = await SyllabusService.saveSyllabusStructure(
      courseId,
      validation.data
    );

    return NextResponse.json({
      status: 'completed',
      message: 'Course structure saved successfully',
      units: units.length,
      topics: topics.length,
    });
  } catch (error) {
    console.error('Error saving structure:', error);

    // Enhanced error logging for Supabase errors
    if (error && typeof error === 'object' && 'code' in error) {
      const supabaseError = error as any;
      console.error('Supabase error details:', {
        code: supabaseError.code,
        message: supabaseError.message,
        details: supabaseError.details,
        hint: supabaseError.hint,
      });
    }

    return NextResponse.json(
      {
        error: {
          code: 'INTERNAL_ERROR',
          message: error instanceof Error ? error.message : 'Failed to save structure',
          details: error instanceof Error ? error.message : undefined,
        },
      },
      { status: 500 }
    );
  }
}
