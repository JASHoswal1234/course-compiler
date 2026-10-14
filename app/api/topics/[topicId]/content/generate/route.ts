import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { ContentService } from '@/lib/services/content.service';
import {
  generateContentRequestSchema,
  type GenerateContentResponse,
} from '@/lib/schemas/content';

export async function POST(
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
      .select('id, title, course:courses!inner(user_id)')
      .eq('id', topicId)
      .single();

    if (topicError || !topic) {
      return NextResponse.json(
        { error: { code: 'NOT_FOUND', message: 'Topic not found' } },
        { status: 404 }
      );
    }

    // Parse and validate request body
    const body = await request.json();
    const validation = generateContentRequestSchema.safeParse(body);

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

    // Generate content
    const content = await ContentService.generateContent(topicId, validation.data);

    const response: GenerateContentResponse = {
      status: 'completed',
      contentId: content.id,
    };

    return NextResponse.json(response, { status: 200 });
  } catch (error) {
    console.error('Error generating content:', error);

    // Check for specific error types
    if (error instanceof Error) {
      if (error.message.includes('GEMINI_API_KEY')) {
        return NextResponse.json(
          {
            error: {
              code: 'CONFIGURATION_ERROR',
              message: 'AI provider not configured',
            },
          },
          { status: 500 }
        );
      }

      if (error.message.includes('rate limit') || error.message.includes('quota') || error.message.includes('high demand')) {
        return NextResponse.json(
          {
            error: {
              code: 'RATE_LIMIT',
              message: 'The AI service is currently experiencing high demand. This is temporary - please try again in a few minutes.',
            },
          },
          { status: 429 }
        );
      }

      if (error.message.includes('schema validation') || error.message.includes('VALIDATION_ERROR')) {
        return NextResponse.json(
          {
            error: {
              code: 'CONTENT_VALIDATION_ERROR',
              message: 'The AI generated content that does not meet quality standards. Please try regenerating.',
            },
          },
          { status: 422 }
        );
      }
    }

    return NextResponse.json(
      {
        error: {
          code: 'INTERNAL_ERROR',
          message: 'Failed to generate content',
          details: error instanceof Error ? error.message : undefined,
        },
      },
      { status: 500 }
    );
  }
}
