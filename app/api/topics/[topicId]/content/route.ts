import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { ContentService } from '@/lib/services/content.service';
import { type GetContentResponse } from '@/lib/schemas/content';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ topicId: string }> }
) {
  try {
    const { topicId } = await params;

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

    // Verify topic exists and user owns the course
    const { data: topic, error: topicError } = await supabase
      .from('topics')
      .select('id, course:courses!inner(user_id)')
      .eq('id', topicId)
      .single();

    if (topicError || !topic) {
      return NextResponse.json(
        { error: { code: 'NOT_FOUND', message: 'Topic not found' } },
        { status: 404 }
      );
    }

    // Get content
    const content = await ContentService.getContent(topicId);

    const response: GetContentResponse = {
      content: content
        ? {
            id: content.id,
            topicId: content.topic_id,
            data: content.content_data,
            promptVersion: content.prompt_version,
            modelVersion: content.model_version,
            createdAt: content.created_at,
            updatedAt: content.updated_at,
          }
        : null,
    };

    return NextResponse.json(response);
  } catch (error) {
    console.error('Error fetching content:', error);
    return NextResponse.json(
      {
        error: {
          code: 'INTERNAL_ERROR',
          message: 'Failed to fetch content',
          details: error instanceof Error ? error.message : undefined,
        },
      },
      { status: 500 }
    );
  }
}
