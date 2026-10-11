import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { CourseService } from '@/lib/services/course.service';
import { createCourseSchema, type ApiError } from '@/lib/schemas/course';

/**
 * GET /api/courses
 * List all courses for the authenticated user
 */
export async function GET() {
  try {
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

    const courses = await CourseService.listCourses();

    return NextResponse.json({ courses }, { status: 200 });
  } catch (error) {
    console.error('GET /api/courses error:', error);
    const errorResponse: ApiError = {
      error: {
        code: 'INTERNAL_ERROR',
        message: 'An error occurred while fetching courses',
      },
    };
    return NextResponse.json(errorResponse, { status: 500 });
  }
}

/**
 * POST /api/courses
 * Create a new course
 */
export async function POST(request: NextRequest) {
  try {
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

    const body = await request.json();
    const validationResult = createCourseSchema.safeParse(body);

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

    const course = await CourseService.createCourse(user.id, validationResult.data);

    return NextResponse.json({ course }, { status: 201 });
  } catch (error) {
    console.error('POST /api/courses error:', error);
    const errorResponse: ApiError = {
      error: {
        code: 'INTERNAL_ERROR',
        message: 'An error occurred while creating the course',
      },
    };
    return NextResponse.json(errorResponse, { status: 500 });
  }
}
