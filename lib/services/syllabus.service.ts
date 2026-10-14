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

    // Use AI to extract document structure
    const aiProvider = createAIProvider();

    const systemPrompt = `You are an expert at analyzing educational documents and extracting their structure.

DOCUMENT TYPE CLASSIFICATION:
First, classify the document type:
- academic_syllabus: Course syllabus with units/modules/weeks and topics, learning objectives, schedule
- assignment_brief: Project/assignment description with requirements, deliverables, submission details
- exam_paper: Exam questions, test papers, quiz materials
- course_material: Lecture notes, readings, reference materials
- unknown: Cannot determine or mixed content

STRUCTURE EXTRACTION RULES:
1. PRESERVE the original section headings and organization from the document
2. For academic syllabi: Extract units/modules/chapters and their topics
3. For assignment briefs: Preserve sections like "Requirements", "What to Build", "Submission Details", etc.
4. For exam papers: Extract question sections, parts, and sub-parts
5. For course materials: Extract chapter/section structure
6. DO NOT invent content that is not in the source
7. DO NOT force assignment briefs into academic unit/topic structure
8. Preserve original terminology (e.g., "Requirements" not "Topics")
9. Include descriptions where they provide meaningful context
10. Order sections as they appear in the document

OUTPUT STRUCTURE:
- documentType: The classified type
- courseTitle: Extract if present (e.g., course name, assignment title, exam title)
- courseDescription: Brief overview if present
- units: Array of top-level sections (preserve original section names)
  - title: Section heading from document (e.g., "Requirements", "Unit 1", "Part A")
  - description: Section description or context if available
  - topics: Array of sub-sections or items
    - title: Sub-section or item name
    - description: Details or context

EXAMPLES:
Academic Syllabus → units: ["Unit 1: Introduction", "Unit 2: Advanced Topics"]
Assignment Brief → units: ["What to Build", "Requirements", "Submission Details"]
Exam Paper → units: ["Part A: Multiple Choice", "Part B: Short Answer"]`;

    const prompt = `Analyze and extract the structure from this document:\n\n${combinedText.substring(0, 30000)}`; // Limit to ~30k chars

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

    // Call RPC function for atomic save with document_type
    const { data, error } = await supabase.rpc('save_course_structure', {
      p_course_id: courseId,
      p_units: unitsData,
      p_document_type: syllabus.documentType,
    });

    if (error) {
      console.error('RPC save_course_structure error:', {
        code: error.code,
        message: error.message,
        details: error.details,
        hint: error.hint,
        courseId,
        unitsCount: unitsData.length,
        topicsCount: unitsData.reduce((sum, u) => sum + (u.topics?.length || 0), 0),
      });
      throw new Error(`Failed to save course structure: ${error.message}`);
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
    documentType?: string | null;
  }> {
    const supabase = await createClient();

    // Get course document_type
    const { data: course, error: courseError } = await supabase
      .from('courses')
      .select('document_type')
      .eq('id', courseId)
      .single();

    if (courseError) {
      console.error('Error fetching course document_type:', courseError);
    }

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
      return { units: [], documentType: course?.document_type };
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

    return { 
      units: unitsWithTopics as Array<Unit & { topics: Topic[] }>,
      documentType: course?.document_type
    };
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
