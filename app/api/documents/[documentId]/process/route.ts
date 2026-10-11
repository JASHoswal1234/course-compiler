import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { DocumentService } from '@/lib/services/document.service';
import { CourseService } from '@/lib/services/course.service';

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ documentId: string }> }
) {
  try {
    const { documentId } = await params;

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

    // Get document
    const document = await DocumentService.getDocument(documentId);
    if (!document) {
      return NextResponse.json(
        { error: { code: 'NOT_FOUND', message: 'Document not found' } },
        { status: 404 }
      );
    }

    // Verify user owns the course
    const course = await CourseService.getCourse(document.course_id);
    if (!course) {
      return NextResponse.json(
        { error: { code: 'FORBIDDEN', message: 'Access denied' } },
        { status: 403 }
      );
    }

    // Check if already processing or completed
    if (document.status === 'processing') {
      return NextResponse.json(
        {
          error: {
            code: 'CONFLICT',
            message: 'Document is already being processed',
          },
        },
        { status: 409 }
      );
    }

    if (document.status === 'completed') {
      return NextResponse.json(
        {
          error: {
            code: 'CONFLICT',
            message: 'Document has already been processed',
          },
        },
        { status: 409 }
      );
    }

    // Update status to processing
    await DocumentService.updateDocumentStatus(documentId, 'processing');

    // Process document (extract text)
    // This runs synchronously for MVP; could be moved to background job later
    try {
      await DocumentService.processDocument(documentId);
    } catch (processingError) {
      // Error already handled in processDocument (status updated to 'failed')
      console.error('Document processing failed:', processingError);
    }

    return NextResponse.json({
      document: {
        id: documentId,
        status: 'processing',
      },
    });
  } catch (error) {
    console.error('Error processing document:', error);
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
