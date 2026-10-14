import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { ContentService } from '@/lib/services/content.service';
import { regenerateContentSectionSchema } from '@/lib/schemas/content';

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ contentId: string }> }
) {
  try {
    const { contentId } = await params;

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

    // Verify content exists and user owns it
    const { data: content, error: contentError } = await supabase
      .from('content')
      .select('id, course:courses!inner(user_id)')
      .eq('id', contentId)
      .single();

    if (contentError || !content) {
      return NextResponse.json(
        { error: { code: 'NOT_FOUND', message: 'Content not found' } },
        { status: 404 }
      );
    }

    // Parse and validate request body
    const body = await request.json();
    const validation = regenerateContentSectionSchema.safeParse(body);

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

    // Regenerate section
    const updatedContent = await ContentService.regenerateSection(
      contentId,
      validation.data.section
    );

    return NextResponse.json({
      status: 'completed',
      contentId: updatedContent.id,
    });
  } catch (error) {
    console.error('Error regenerating section:', error);

    return NextResponse.json(
      {
        error: {
          code: 'INTERNAL_ERROR',
          message: 'Failed to regenerate section',
          details: error instanceof Error ? error.message : undefined,
        },
      },
      { status: 500 }
    );
  }
}
