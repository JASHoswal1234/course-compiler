import type { DocumentType } from '@/lib/schemas/syllabus';

/**
 * Get contextual labels for course structure based on document type
 * 
 * @param documentType - The type of document (or null for backward compatibility)
 * @returns Object with unitLabel and topicLabel strings
 */
export function getDocumentLabels(documentType: string | null | undefined): {
  unitLabel: string;
  topicLabel: string;
  unitLabelPlural: string;
  topicLabelPlural: string;
} {
  // Default to academic_syllabus for backward compatibility
  const type = documentType || 'academic_syllabus';

  switch (type) {
    case 'assignment_brief':
      return {
        unitLabel: 'Section',
        topicLabel: 'Item',
        unitLabelPlural: 'Sections',
        topicLabelPlural: 'Items',
      };
    case 'exam_paper':
      return {
        unitLabel: 'Part',
        topicLabel: 'Question',
        unitLabelPlural: 'Parts',
        topicLabelPlural: 'Questions',
      };
    case 'course_material':
      return {
        unitLabel: 'Chapter',
        topicLabel: 'Section',
        unitLabelPlural: 'Chapters',
        topicLabelPlural: 'Sections',
      };
    case 'unknown':
      return {
        unitLabel: 'Section',
        topicLabel: 'Item',
        unitLabelPlural: 'Sections',
        topicLabelPlural: 'Items',
      };
    case 'academic_syllabus':
    default:
      return {
        unitLabel: 'Unit',
        topicLabel: 'Topic',
        unitLabelPlural: 'Units',
        topicLabelPlural: 'Topics',
      };
  }
}

/**
 * Get display name for document type
 */
export function getDocumentTypeName(documentType: string | null | undefined): string {
  const type = documentType || 'academic_syllabus';
  
  switch (type) {
    case 'assignment_brief':
      return 'Assignment Brief';
    case 'exam_paper':
      return 'Exam Paper';
    case 'course_material':
      return 'Course Material';
    case 'unknown':
      return 'Unknown';
    case 'academic_syllabus':
    default:
      return 'Academic Syllabus';
  }
}
