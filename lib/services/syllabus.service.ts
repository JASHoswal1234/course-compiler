import { createClient } from '@/lib/supabase/server';
import { createAIProvider } from '@/lib/ai';
import { extractedSyllabusSchema, type ExtractedSyllabus, type Unit, type Topic } from '@/lib/schemas/syllabus';
import { DocumentService } from './document.service';

export class SyllabusService {
  /**
   * Parse syllabus from documents using AI
   */
  static async parseSyllabus(
    courseId: string,
    documentIds?: string[]
  ): Promise<ExtractedSyllabus> {
    const supabase = await createClient();

    // Get documents
    let documents;
    if (documentIds && documentIds.length > 0) {
      const { data, error } = await supabase
        .from('documents')
        .select('*')
        .eq('course_id', courseId)
        .in('id', documentIds)
        .eq('status', 'completed');

      if (error) {
        throw new Error('Failed to fetch documents');
      }
      documents = data;
    } else {
      // Use all completed documents for this course
      const { data, error } = await supabase
        .from('documents')
        .select('*')
        .eq('course_id', courseId)
        .eq('status', 'completed');

      if (error) {
        throw new Error('Failed to fetch documents');
      }
      documents = data;
    }

    if (!documents || documents.length === 0) {
      throw new Error('No completed documents found for this course');
    }

    // Combine extracted text from all documents
    const combinedText = documents
      .map((doc) => {
        const source = `[Source: ${doc.filename}]\n`;
        return source + (doc.extracted_text || '');
      })
      .join('\n\n---\n\n');

    if (!combinedText.trim()) {
      throw new Error('No text content found in documents');
    }

    // Use AI to extract syllabus structure
    const aiProvider = createAIProvider();

    const systemPrompt = `You are an expert at analyzing academic syllabi and course materials. Extract the course structure from the provided text.

Rules:
1. Identify all major units/modules/chapters as separate units
2. For each unit, extract all topics/subtopics that are explicitly mentioned
3. Preserve the original wording from the syllabus as much as possible
4. Do not invent topics that are not mentioned in the source material
5. If a course title or description is present, extract it
6. Order units and topics as they appear in the syllabus
7. For unit descriptions, include key themes or learning objectives if mentioned
8. For topic descriptions, include brief context if available

Output format: JSON with courseTitle, courseDescription (optional), and units array.
Each unit has title, description (optional), and topics array.
Each topic has title and description (optional).`;

    const prompt = `Extract the course structure from this syllabus/course material:\n\n${combinedText.substring(0, 30000)}`; // Limit to ~30k chars to stay within context

    const result = await aiProvider.generateStructured({
      prompt,
      systemPrompt,
      schema: extractedSyllabusSchema,
      temperature: 0.3, // Lower temperature for more consistent extraction
    });

    return result.data;
  }

  /**
   * Save extracted syllabus structure to database using atomic RPC
   */
  static async saveSyllabusStructure(
    courseId: string,
    syllabus: ExtractedSyllabus
  ): Promise<{ units: Unit[]; topics: Topic[] }> {
    const supabase = await createClient();

    // Prepare units data for RPC
    const unitsData = syllabus.units.map((unit, unitIndex) => ({
      title: unit.title,
      description: unit.description || null,
      orderIndex: unitIndex,
      topics: unit.topics.map((topic, topicIndex) => ({
        title: topic.title,
        description: topic.description || null,
        orderIndex: topicIndex,
      })),
    }));

    // Call RPC function for atomic save
    const { data, error } = await supabase.rpc('save_course_structure', {
      p_course_id: courseId,
      p_units: unitsData,
    });

    if (error) {
      console.error('Error saving structure:', error);
      throw new Error('Failed to save course structure');
    }

    // Update course title/description if provided
    if (syllabus.courseTitle || syllabus.courseDescription) {
      const updateData: Record<string, unknown> = {};
      if (syllabus.courseTitle) updateData.title = syllabus.courseTitle;
      if (syllabus.courseDescription) updateData.description = syllabus.courseDescription;

      await supabase.from('courses').update(updateData).eq('id', courseId);
    }

    return {
      units: data.units as Unit[],
      topics: data.topics as Topic[],
    };
  }

  /**
   * Get course structure (units with topics)
   */
  static async getCourseStructure(courseId: string): Promise<{
    units: Array<Unit & { topics: Topic[] }>;
  }> {
    const supabase = await createClient();

    // Get units
    const { data: units, error: unitsError } = await supabase
      .from('units')
      .select('*')
      .eq('course_id', courseId)
      .order('order_index', { ascending: true });

    if (unitsError) {
      throw new Error('Failed to fetch units');
    }

    if (!units || units.length === 0) {
      return { units: [] };
    }

    // Get topics for all units
    const { data: topics, error: topicsError } = await supabase
      .from('topics')
      .select('*')
      .eq('course_id', courseId)
      .order('order_index', { ascending: true });

    if (topicsError) {
      throw new Error('Failed to fetch topics');
    }

    // Group topics by unit
    const unitsWithTopics = units.map((unit) => ({
      ...unit,
      topics: (topics || []).filter((topic) => topic.unit_id === unit.id),
    }));

    return { units: unitsWithTopics as Array<Unit & { topics: Topic[] }> };
  }

  /**
   * Delete existing course structure
   */
  static async deleteExistingStructure(courseId: string): Promise<void> {
    const supabase = await createClient();

    // Delete units (will cascade to topics)
    const { error } = await supabase.from('units').delete().eq('course_id', courseId);

    if (error) {
      console.error('Error deleting existing structure:', error);
      throw new Error('Failed to delete existing structure');
    }
  }

  /**
   * Update unit
   */
  static async updateUnit(
    unitId: string,
    updates: { title?: string; description?: string | null; order_index?: number }
  ): Promise<Unit> {
    const supabase = await createClient();

    const { data: unit, error } = await supabase
      .from('units')
      .update(updates)
      .eq('id', unitId)
      .select()
      .single();

    if (error) {
      throw new Error('Failed to update unit');
    }

    return unit as Unit;
  }

  /**
   * Update topic
   */
  static async updateTopic(
    topicId: string,
    updates: { title?: string; description?: string | null; order_index?: number }
  ): Promise<Topic> {
    const supabase = await createClient();

    const { data: topic, error } = await supabase
      .from('topics')
      .update(updates)
      .eq('id', topicId)
      .select()
      .single();

    if (error) {
      throw new Error('Failed to update topic');
    }

    return topic as Topic;
  }

  /**
   * Delete unit (will cascade to topics)
   */
  static async deleteUnit(unitId: string): Promise<void> {
    const supabase = await createClient();

    const { error } = await supabase.from('units').delete().eq('id', unitId);

    if (error) {
      throw new Error('Failed to delete unit');
    }
  }

  /**
   * Delete topic
   */
  static async deleteTopic(topicId: string): Promise<void> {
    const supabase = await createClient();

    const { error } = await supabase.from('topics').delete().eq('id', topicId);

    if (error) {
      throw new Error('Failed to delete topic');
    }
  }

  /**
   * Create unit
   */
  static async createUnit(
    courseId: string,
    data: { title: string; description?: string; order_index: number }
  ): Promise<Unit> {
    const supabase = await createClient();

    const { data: unit, error } = await supabase
      .from('units')
      .insert({
        course_id: courseId,
        title: data.title,
        description: data.description || null,
        order_index: data.order_index,
      })
      .select()
      .single();

    if (error) {
      throw new Error('Failed to create unit');
    }

    return unit as Unit;
  }

  /**
   * Create topic
   */
  static async createTopic(
    unitId: string,
    courseId: string,
    data: { title: string; description?: string; order_index: number }
  ): Promise<Topic> {
    const supabase = await createClient();

    const { data: topic, error } = await supabase
      .from('topics')
      .insert({
        unit_id: unitId,
        course_id: courseId,
        title: data.title,
        description: data.description || null,
        order_index: data.order_index,
      })
      .select()
      .single();

    if (error) {
      throw new Error('Failed to create topic');
    }

    return topic as Topic;
  }
}
