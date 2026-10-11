import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { SyllabusService } from '@/lib/services/syllabus.service';
import { z } from 'zod';

const reorderSchema = z.object({
  newIndex: z.number().int().min(0),
});

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ unitId: string }> }
) {
  try {
    const { unitId } = await params;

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

    // Get unit and verify ownership
    const { data: unit, error: unitError } = await supabase
      .from('units')
      .select('id, course_id, order_index')
      .eq('id', unitId)
      .single();

    if (unitError || !unit) {
      return NextResponse.json(
        { error: { code: 'NOT_FOUND', message: 'Unit not found' } },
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
    const oldIndex = unit.order_index;

    // No change needed
    if (newIndex === oldIndex) {
      return NextResponse.json({ success: true });
    }

    // Get all units for this course to reorder
    const { data: allUnits, error: unitsError } = await supabase
      .from('units')
      .select('id, order_index')
      .eq('course_id', unit.course_id)
      .order('order_index', { ascending: true });

    if (unitsError || !allUnits) {
      throw new Error('Failed to fetch units');
    }

    // Validate newIndex is within bounds
    if (newIndex >= allUnits.length) {
      return NextResponse.json(
        { error: { code: 'INVALID_INDEX', message: 'New index out of bounds' } },
        { status: 400 }
      );
    }

    // Reorder logic:
    // Remove unit from oldIndex, insert at newIndex, update all affected
    const updates: { id: string; order_index: number }[] = [];
    
    if (newIndex > oldIndex) {
      // Moving down: shift units between oldIndex+1 and newIndex up
      allUnits.forEach((u, idx) => {
        if (u.id === unitId) {
          updates.push({ id: u.id, order_index: newIndex });
        } else if (idx > oldIndex && idx <= newIndex) {
          updates.push({ id: u.id, order_index: idx - 1 });
        }
      });
    } else {
      // Moving up: shift units between newIndex and oldIndex-1 down
      allUnits.forEach((u, idx) => {
        if (u.id === unitId) {
          updates.push({ id: u.id, order_index: newIndex });
        } else if (idx >= newIndex && idx < oldIndex) {
          updates.push({ id: u.id, order_index: idx + 1 });
        }
      });
    }

    // Apply updates
    for (const update of updates) {
      await supabase
        .from('units')
        .update({ order_index: update.order_index })
        .eq('id', update.id);
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error reordering unit:', error);
    return NextResponse.json(
      {
        error: {
          code: 'INTERNAL_ERROR',
          message: 'Failed to reorder unit',
        },
      },
      { status: 500 }
    );
  }
}
