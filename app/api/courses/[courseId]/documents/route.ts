import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { DocumentService } from '@/lib/services/document.service';
import { CourseService } from '@/lib/services/course.service';
import { validateFile } from '@/lib/schemas/document';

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

    // Parse multipart form data
    const formData = await request.formData();
    const file = formData.get('file') as File | null;

    if (!file) {
      return NextResponse.json(
        {
          error: {
            code: 'VALIDATION_ERROR',
            message: 'File is required',
            details: { field: 'file' },
          },
        },
        { status: 400 }
      );
    }

    // Validate file
    const validation = validateFile(file);
    if (!validation.valid) {
      return NextResponse.json(
        {
          error: {
            code: 'VALIDATION_ERROR',
            message: validation.error,
            details: { field: 'file' },
          },
        },
        { status: 400 }
      );
    }

    // Upload file to storage
    const { path, error: uploadError } = await DocumentService.uploadFile(
      courseId,
      file,
      user.id
    );

    if (uploadError) {
      return NextResponse.json(
        {
          error: {
            code: 'UPLOAD_FAILED',
            message: 'Failed to upload file',
            details: { reason: uploadError },
          },
        },
        { status: 500 }
      );
    }

    // Create document record
    const document = await DocumentService.createDocument(
      courseId,
      file.name,
      path,
      file.type,
      file.size
    );

    return NextResponse.json(
      {
        document: {
          id: document.id,
          courseId: document.course_id,
          filename: document.filename,
          mimeType: document.mime_type,
          fileSize: document.file_size,
          status: document.status,
          createdAt: document.created_at,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('Error uploading document:', error);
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

export async function GET(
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

    // Get documents
    const documents = await DocumentService.listDocuments(courseId);

    return NextResponse.json({
      documents: documents.map((doc) => ({
        id: doc.id,
        courseId: doc.course_id,
        filename: doc.filename,
        mimeType: doc.mime_type,
        fileSize: doc.file_size,
        status: doc.status,
        errorMessage: doc.error_message,
        metadata: doc.metadata,
        createdAt: doc.created_at,
        processedAt: doc.processed_at,
      })),
    });
  } catch (error) {
    console.error('Error listing documents:', error);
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
