import { createClient } from '@/lib/supabase/server';
import { createAIProvider } from '@/lib/ai';
import { RetrievalService } from './retrieval.service';
import {
  conceptContentSchema,
  type ConceptContent,
  type Content,
  type SourceReference,
} from '@/lib/schemas/content';

const PROMPT_VERSION = 'v1';

export class ContentService {
  /**
   * Generate content for a topic
   */
  static async generateContent(
    topicId: string,
    options: {
      includeExamples?: boolean;
      includeCode?: boolean;
    } = {}
  ): Promise<Content> {
    const { includeExamples = true, includeCode = false } = options;

    // Retrieve relevant context
    const context = await RetrievalService.retrieveForTopic(topicId, {
      topK: 5,
      similarityThreshold: 0.7,
    });

    // Build prompt
    const systemPrompt = this.buildSystemPrompt(context, {
      includeExamples,
      includeCode,
    });

    const prompt = this.buildPrompt(context);

    // Generate structured content
    const aiProvider = createAIProvider();
    const model = process.env.GEMINI_MODEL || 'gemini-3.8-flash';

    const result = await aiProvider.generateStructured({
      prompt,
      systemPrompt,
      schema: conceptContentSchema,
      temperature: 0.3, // Lower temperature for consistent, accurate content
      model,
    });

    // Remove any AI-generated references (we'll use actual source chunks instead)
    const contentData = {
      ...result.data,
      references: undefined, // Remove AI-generated references
    };

    // Extract source references from chunks
    const sourceReferences: SourceReference[] = context.chunks.map((chunk) => ({
      documentId: chunk.source.documentId,
      filename: chunk.source.filename,
      chunkId: chunk.source.chunkId,
      page: chunk.source.page,
      section: chunk.source.section,
    }));

    // Save to database
    const supabase = await createClient();

    // Get course_id from topic
    const { data: topic } = await supabase
      .from('topics')
      .select('course_id')
      .eq('id', topicId)
      .single();

    if (!topic) {
      throw new Error('Topic not found');
    }

    // Insert or update content
    const { data: content, error } = await supabase
      .from('content')
      .upsert(
        {
          topic_id: topicId,
          course_id: topic.course_id,
          content_data: contentData,
          prompt_version: PROMPT_VERSION,
          model_version: model,
          source_references: sourceReferences,
          updated_at: new Date().toISOString(),
        },
        {
          onConflict: 'topic_id',
        }
      )
      .select()
      .single();

    if (error) {
      console.error('Error saving content:', error);
      throw new Error('Failed to save content');
    }

    return content as Content;
  }

  /**
   * Get content for a topic
   */
  static async getContent(topicId: string): Promise<Content | null> {
    const supabase = await createClient();

    const { data: content, error } = await supabase
      .from('content')
      .select('*')
      .eq('topic_id', topicId)
      .maybeSingle();

    if (error) {
      console.error('Error fetching content:', error);
      throw new Error('Failed to fetch content');
    }

    return content as Content | null;
  }

  /**
   * Regenerate a specific section of content
   */
  static async regenerateSection(
    contentId: string,
    section: keyof ConceptContent
  ): Promise<Content> {
    const supabase = await createClient();

    // Get existing content
    const { data: existingContent, error: fetchError } = await supabase
      .from('content')
      .select('*')
      .eq('id', contentId)
      .single();

    if (fetchError || !existingContent) {
      throw new Error('Content not found');
    }

    // Get topic context for regeneration
    const context = await RetrievalService.retrieveForTopic(existingContent.topic_id, {
      topK: 5,
      similarityThreshold: 0.7,
    });

    // Build section-specific prompt
    const systemPrompt = this.buildSectionPrompt(section, context);
    const prompt = `Regenerate the "${section}" section for: ${context.courseContext.topicTitle}`;

    // Generate new section content
    const aiProvider = createAIProvider();
    const model = process.env.GEMINI_MODEL || 'gemini-3.8-flash';

    const sectionSchema = this.getSectionSchema(section);
    const result = await aiProvider.generateStructured({
      prompt,
      systemPrompt,
      schema: sectionSchema,
      temperature: 0.4,
      model,
    });

    // Update only the specified section
    const updatedContentData = {
      ...existingContent.content_data,
      [section]: result.data[section],
    };

    // Save updated content
    const { data: content, error: updateError } = await supabase
      .from('content')
      .update({
        content_data: updatedContentData,
        updated_at: new Date().toISOString(),
      })
      .eq('id', contentId)
      .select()
      .single();

    if (updateError) {
      console.error('Error updating content:', updateError);
      throw new Error('Failed to update content');
    }

    return content as Content;
  }

  /**
   * Delete content for a topic
   */
  static async deleteContent(topicId: string): Promise<void> {
    const supabase = await createClient();

    const { error } = await supabase.from('content').delete().eq('topic_id', topicId);

    if (error) {
      console.error('Error deleting content:', error);
      throw new Error('Failed to delete content');
    }
  }

  /**
   * Build system prompt for content generation
   */
  private static buildSystemPrompt(
    context: Awaited<ReturnType<typeof RetrievalService.retrieveForTopic>>,
    options: { includeExamples: boolean; includeCode: boolean }
  ): string {
    return `You are an expert educator creating structured learning content for "${context.courseContext.courseTitle}".

Your task is to generate high-quality educational content for the topic "${context.courseContext.topicTitle}" (Unit: ${context.courseContext.unitTitle}).

CRITICAL RULES:
1. Base your explanations on the provided source material when available
2. Distinguish clearly between source-grounded information and general subject knowledge
3. Use clear, accurate definitions and explanations
4. Make simple explanations accessible without sacrificing accuracy
5. Technical explanations should use proper terminology
6. ${options.includeExamples ? 'Include examples as structured objects with "title" and "description" fields, optionally with "explanation"' : 'Omit examples unless highly relevant'}
7. ${options.includeCode ? 'Include code examples when applicable' : 'Omit code examples'}
8. DO NOT generate the "references" field - source references are added automatically
9. DO NOT generate the "diagrams" field - diagrams are added separately by the system
10. Leave optional fields undefined or omit them if they are not applicable rather than generating filler content
11. Focus on exam-relevant material for the examAnswer field
12. Do NOT invent facts, rules, or specific details that are not present in the source material
13. If source material is insufficient for a field, omit that field rather than inventing information

FORMATTING RULES:
- Use Markdown formatting for all text fields (definition, simpleExplanation, technicalExplanation, examAnswer)
- Use **bold** for emphasis on key terms and concepts
- Use *italics* for technical terms being introduced
- Use \`inline code\` for variable names, function names, or short code snippets
- Use bullet points (-) for lists within explanations
- Use numbered lists (1., 2., 3.) for sequential steps or ordered information
- Use > for important notes or warnings
- DO NOT use headings (# ## ###) within field content - section titles are provided by the UI
- Keep markdown clean and readable - avoid excessive formatting

MATHEMATICAL NOTATION:
- Use LaTeX syntax for mathematical expressions
- Inline math: $x = y$ or $E = mc^2$
- Block math (displayed): $$\\int_0^1 x^2 dx$$ or $$\\frac{a}{b}$$
- Common operators: \\sum, \\prod, \\int, \\frac{}{}, \\sqrt{}, \\alpha, \\beta, etc.
- Escape backslashes properly in JSON: use \\\\ for LaTeX backslash
- Test examples: $O(n \\log n)$, $$P(A|B) = \\frac{P(B|A)P(A)}{P(B)}$$

SCHEMA REQUIREMENTS:
- title: string (must match: "${context.courseContext.topicTitle}")
- definition, simpleExplanation, technicalExplanation, examAnswer: markdown-formatted strings
- examples: array of objects with { title: string, description: string (markdown), explanation?: string (markdown) }
- prerequisites, keyPoints, applications, advantages, disadvantages, limitations, commonMistakes, relatedTopics: arrays of plain strings (no markdown)
- algorithm, pseudocode: plain text (no markdown)
- Do NOT generate "references" or "diagrams" fields

Only include information that is directly stated or clearly implied by the source material.`;
  }

  /**
   * Build user prompt with context
   */
  private static buildPrompt(
    context: Awaited<ReturnType<typeof RetrievalService.retrieveForTopic>>
  ): string {
    let prompt = `Topic: ${context.courseContext.topicTitle}\n`;
    prompt += `Unit: ${context.courseContext.unitTitle}\n`;

    if (context.courseContext.topicDescription) {
      prompt += `Description: ${context.courseContext.topicDescription}\n`;
    }

    if (context.chunks.length > 0) {
      prompt += `\nRelevant material from course documents:\n\n`;
      context.chunks.forEach((chunk, index) => {
        prompt += `[Source ${index + 1}: ${chunk.source.filename}${chunk.source.page ? `, page ${chunk.source.page}` : ''}]\n`;
        prompt += `${chunk.content}\n\n`;
      });
    } else {
      prompt += `\nNo specific course material found. Generate content based on standard subject knowledge.\n`;
    }

    prompt += `\nGenerate comprehensive structured content following the ConceptContent schema.`;

    return prompt;
  }

  /**
   * Build section-specific regeneration prompt
   */
  private static buildSectionPrompt(
    section: keyof ConceptContent,
    context: Awaited<ReturnType<typeof RetrievalService.retrieveForTopic>>
  ): string {
    const sectionGuidance: Record<string, string> = {
      definition: 'Provide a clear, concise, technically accurate one-line definition.',
      simpleExplanation:
        'Explain the concept in simple terms accessible to beginners without sacrificing accuracy.',
      technicalExplanation:
        'Provide a detailed technical explanation using proper terminology.',
      examples: 'Provide clear, concrete examples that demonstrate the concept.',
      algorithm: 'Describe the algorithm or step-by-step process if applicable.',
      examAnswer:
        'Provide an exam-ready answer at the appropriate depth and structure for typical exam questions.',
    };

    const guidance = sectionGuidance[section] || `Generate the ${section} section.`;

    return `You are regenerating the "${section}" section for "${context.courseContext.topicTitle}".

${guidance}

Use the course material when available, but clearly distinguish source-grounded content from general subject knowledge.`;
  }

  /**
   * Get Zod schema for a specific section
   */
  private static getSectionSchema(section: keyof ConceptContent) {
    // Create a partial schema for the specific section
    // For section regeneration, we accept any valid object with that field
    return conceptContentSchema.partial();
  }
}
