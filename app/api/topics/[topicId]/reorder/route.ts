import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { z } from 'zod';

const reorderSchema = z.object({
  newIndex: z.number().int().min(0),
});

export async function PATCH(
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

    // Get topic and verify ownership
    const { data: topic, error: topicError } = await supabase
      .from('topics')
      .select('id, unit_id, course_id, order_index')
      .eq('id', topicId)
      .single();

    if (topicError || !topic) {
      return NextResponse.json(
        { error: { code: 'NOT_FOUND', message: 'Topic not found' } },
        { status: 404 }
      );
    }

    // Parse request body
    const body = await request.json();
    const validation = reorderSchema.safeParse(body);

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

    const { newIndex } = validation.data;
    const oldIndex = topic.order_index;

    // No change needed
    if (newIndex === oldIndex) {
      return NextResponse.json({ success: true });
    }

    // Get all topics for this unit to reorder
    const { data: allTopics, error: topicsError } = await supabase
      .from('topics')
      .select('id, order_index')
      .eq('unit_id', topic.unit_id)
      .order('order_index', { ascending: true });

    if (topicsError || !allTopics) {
      throw new Error('Failed to fetch topics');
    }

    // Validate newIndex is within bounds
    if (newIndex >= allTopics.length) {
      return NextResponse.json(
        { error: { code: 'INVALID_INDEX', message: 'New index out of bounds' } },
        { status: 400 }
      );
    }

    // Reorder logic:
    // Remove topic from oldIndex, insert at newIndex, update all affected
    const updates: { id: string; order_index: number }[] = [];
    
    if (newIndex > oldIndex) {
      // Moving down: shift topics between oldIndex+1 and newIndex up
      allTopics.forEach((t, idx) => {
        if (t.id === topicId) {
          updates.push({ id: t.id, order_index: newIndex });
        } else if (idx > oldIndex && idx <= newIndex) {
          updates.push({ id: t.id, order_index: idx - 1 });
        }
      });
    } else {
      // Moving up: shift topics between newIndex and oldIndex-1 down
      allTopics.forEach((t, idx) => {
        if (t.id === topicId) {
          updates.push({ id: t.id, order_index: newIndex });
        } else if (idx >= newIndex && idx < oldIndex) {
          updates.push({ id: t.id, order_index: idx + 1 });
        }
      });
    }

    // Apply updates
    for (const update of updates) {
      await supabase
        .from('topics')
        .update({ order_index: update.order_index })
        .eq('id', update.id);
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error reordering topic:', error);
    return NextResponse.json(
      {
        error: {
          code: 'INTERNAL_ERROR',
          message: 'Failed to reorder topic',
        },
      },
      { status: 500 }
    );
  }
}
