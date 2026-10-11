import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { CourseService } from '@/lib/services/course.service';
import { updateCourseSchema, type ApiError } from '@/lib/schemas/course';

/**
 * GET /api/courses/:courseId
 * Get a single course
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ courseId: string }> }
) {
  try {
    const { courseId } = await params;
    const supabase = await createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();

    if (authError || !user) {
      const errorResponse: ApiError = {
        error: {
          code: 'UNAUTHORIZED',
          message: 'Authentication required',
        },
      };
      return NextResponse.json(errorResponse, { status: 401 });
    }

    const course = await CourseService.getCourse(courseId);

    if (!course) {
      const errorResponse: ApiError = {
        error: {
          code: 'NOT_FOUND',
          message: 'Course not found',
        },
      };
      return NextResponse.json(errorResponse, { status: 404 });
    }

    return NextResponse.json({ course }, { status: 200 });
  } catch (error) {
    console.error('GET /api/courses/:courseId error:', error);
    const errorResponse: ApiError = {
      error: {
        code: 'INTERNAL_ERROR',
        message: 'An error occurred while fetching the course',
      },
    };
    return NextResponse.json(errorResponse, { status: 500 });
  }
}

/**
 * PATCH /api/courses/:courseId
 * Update a course
 */
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ courseId: string }> }
) {
  try {
    const { courseId } = await params;
    const supabase = await createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();

    if (authError || !user) {
      const errorResponse: ApiError = {
        error: {
          code: 'UNAUTHORIZED',
          message: 'Authentication required',
        },
      };
      return NextResponse.json(errorResponse, { status: 401 });
    }

    // Check if course exists and user owns it
    const existingCourse = await CourseService.getCourse(courseId);
    if (!existingCourse) {
      const errorResponse: ApiError = {
        error: {
          code: 'NOT_FOUND',
          message: 'Course not found',
        },
      };
      return NextResponse.json(errorResponse, { status: 404 });
    }

    const body = await request.json();
    const validationResult = updateCourseSchema.safeParse(body);

    if (!validationResult.success) {
      const errorResponse: ApiError = {
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Invalid request data',
          details: validationResult.error.flatten().fieldErrors,
        },
      };
      return NextResponse.json(errorResponse, { status: 400 });
    }

    const course = await CourseService.updateCourse(courseId, validationResult.data);

    return NextResponse.json({ course }, { status: 200 });
  } catch (error) {
    console.error('PATCH /api/courses/:courseId error:', error);
    const errorResponse: ApiError = {
      error: {
        code: 'INTERNAL_ERROR',
        message: 'An error occurred while updating the course',
      },
    };
    return NextResponse.json(errorResponse, { status: 500 });
  }
}

/**
 * DELETE /api/courses/:courseId
 * Delete a course
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ courseId: string }> }
) {
  try {
    const { courseId } = await params;
    const supabase = await createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();

    if (authError || !user) {
      const errorResponse: ApiError = {
        error: {
          code: 'UNAUTHORIZED',
          message: 'Authentication required',
        },
      };
      return NextResponse.json(errorResponse, { status: 401 });
    }

    // Check if course exists and user owns it
    const existingCourse = await CourseService.getCourse(courseId);
    if (!existingCourse) {
      const errorResponse: ApiError = {
        error: {
          code: 'NOT_FOUND',
          message: 'Course not found',
        },
      };
      return NextResponse.json(errorResponse, { status: 404 });
    }

    await CourseService.deleteCourse(courseId);

    return NextResponse.json({ success: true }, { status: 200 });
  } catch (error) {
    console.error('DELETE /api/courses/:courseId error:', error);
    const errorResponse: ApiError = {
      error: {
        code: 'INTERNAL_ERROR',
        message: 'An error occurred while deleting the course',
      },
    };
    return NextResponse.json(errorResponse, { status: 500 });
  }
}
