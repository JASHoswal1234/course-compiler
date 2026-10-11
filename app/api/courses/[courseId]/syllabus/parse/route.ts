import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { CourseService } from '@/lib/services/course.service';
import { SyllabusService } from '@/lib/services/syllabus.service';
import { parseSyllabusRequestSchema } from '@/lib/schemas/syllabus';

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
    const validation = parseSyllabusRequestSchema.safeParse(body);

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

    const { documentIds } = validation.data;

    // Parse syllabus using AI
    const extractedSyllabus = await SyllabusService.parseSyllabus(courseId, documentIds);

    // Check if course already has structure
    const existingStructure = await SyllabusService.getCourseStructure(courseId);

    // Always return draft for review - never auto-save
    return NextResponse.json({
      status: 'draft',
      message: existingStructure.units.length > 0 
        ? 'Review extracted structure. Saving will replace existing structure.'
        : 'Review extracted structure before saving.',
      extracted: extractedSyllabus,
      hasExisting: existingStructure.units.length > 0,
    });
  } catch (error) {
    console.error('Error parsing syllabus:', error);

    // Check if it's an AI provider error with more context
    if (error instanceof Error) {
      if (error.message.includes('No completed documents')) {
        return NextResponse.json(
          {
            error: {
              code: 'NO_DOCUMENTS',
              message: 'No completed documents found. Please upload and process documents first.',
            },
          },
          { status: 422 }
        );
      }

      if (error.message.includes('GEMINI_API_KEY')) {
        return NextResponse.json(
          {
            error: {
              code: 'CONFIGURATION_ERROR',
              message: 'AI provider not configured. Please contact administrator.',
            },
          },
          { status: 500 }
        );
      }
    }

    return NextResponse.json(
      {
        error: {
          code: 'INTERNAL_ERROR',
          message: 'An unexpected error occurred while parsing syllabus',
          details: error instanceof Error ? error.message : undefined,
        },
      },
      { status: 500 }
    );
  }
}
