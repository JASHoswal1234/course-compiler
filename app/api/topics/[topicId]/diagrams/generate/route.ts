import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { ContentService } from '@/lib/services/content.service';
import { DiagramGenerationService } from '@/lib/services/diagram-generation.service';
import { RetrievalService } from '@/lib/services/retrieval.service';
import { z } from 'zod';

const generateDiagramsRequestSchema = z.object({
  maxDiagrams: z.number().int().min(1).max(3).optional().default(2),
  regenerate: z.boolean().optional().default(false),
});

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

    // Verify ownership
    if ((topic.course as any).user_id !== user.id) {
      return NextResponse.json(
        { error: { code: 'FORBIDDEN', message: 'Access denied' } },
        { status: 403 }
      );
    }

    // Parse and validate request
    const body = await request.json();
    const validation = generateDiagramsRequestSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        {
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Invalid request parameters',
            details: validation.error.issues,
          },
        },
        { status: 400 }
      );
    }

    const { maxDiagrams, regenerate } = validation.data;

    // Get existing content
    const existingContent = await ContentService.getContent(topicId);

    if (!existingContent) {
      return NextResponse.json(
        {
          error: {
            code: 'CONTENT_NOT_FOUND',
            message: 'Topic content must be generated before creating diagrams',
          },
        },
        { status: 404 }
      );
    }

    // Check if diagrams already exist and regenerate is false
    if (
      !regenerate &&
      existingContent.content_data.diagrams &&
      existingContent.content_data.diagrams.length > 0
    ) {
      return NextResponse.json(
        {
          error: {
            code: 'DIAGRAMS_EXIST',
            message: 'Diagrams already exist. Set regenerate=true to replace them.',
          },
        },
        { status: 409 }
      );
    }

    // Get topic context for diagram generation
    const context = await RetrievalService.retrieveForTopic(topicId, {
      topK: 3, // Fewer chunks for diagram generation
      similarityThreshold: 0.7,
    });

    // Generate diagrams
    const result = await DiagramGenerationService.generateDiagrams(
      context,
      existingContent.content_data,
      { maxDiagrams }
    );

    // Update content with diagrams (preserve all other fields)
    const updatedContentData = {
      ...existingContent.content_data,
      diagrams: result.diagrams,
    };

    // Save to database
    const { data: updatedContent, error: updateError } = await supabase
      .from('content')
      .update({
        content_data: updatedContentData,
        updated_at: new Date().toISOString(),
      })
      .eq('id', existingContent.id)
      .select()
      .single();

    if (updateError) {
      console.error('Error saving diagrams:', updateError);
      return NextResponse.json(
        { error: { code: 'SAVE_ERROR', message: 'Failed to save diagrams' } },
        { status: 500 }
      );
    }

    return NextResponse.json(
      {
        status: 'success',
        diagrams: result.diagrams,
        diagramCount: result.diagrams.length,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('Error generating diagrams:', error);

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

      if (
        error.message.includes('rate limit') ||
        error.message.includes('quota') ||
        error.message.includes('high demand')
      ) {
        return NextResponse.json(
          {
            error: {
              code: 'RATE_LIMIT',
              message:
                'The AI service is currently experiencing high demand. Please try again in a few minutes.',
            },
          },
          { status: 429 }
        );
      }

      if (error.message.includes('validation') || error.message.includes('invalid diagram')) {
        return NextResponse.json(
          {
            error: {
              code: 'DIAGRAM_VALIDATION_ERROR',
              message:
                'AI generated invalid diagrams. This is temporary - please try regenerating.',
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
          message: 'Failed to generate diagrams',
          details: error instanceof Error ? error.message : undefined,
        },
      },
      { status: 500 }
    );
  }
}
