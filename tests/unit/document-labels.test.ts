import { describe, it, expect } from 'vitest';
import { getDocumentLabels, getDocumentTypeName } from '@/lib/utils/document-labels';

describe('Document Labels Utility', () => {
  describe('getDocumentLabels', () => {
    it('should return Unit/Topic labels for academic_syllabus', () => {
      const labels = getDocumentLabels('academic_syllabus');

      expect(labels.unitLabel).toBe('Unit');
      expect(labels.topicLabel).toBe('Topic');
      expect(labels.unitLabelPlural).toBe('Units');
      expect(labels.topicLabelPlural).toBe('Topics');
    });

    it('should return Section/Item labels for assignment_brief', () => {
      const labels = getDocumentLabels('assignment_brief');

      expect(labels.unitLabel).toBe('Section');
      expect(labels.topicLabel).toBe('Item');
      expect(labels.unitLabelPlural).toBe('Sections');
      expect(labels.topicLabelPlural).toBe('Items');
    });

    it('should return Part/Question labels for exam_paper', () => {
      const labels = getDocumentLabels('exam_paper');

      expect(labels.unitLabel).toBe('Part');
      expect(labels.topicLabel).toBe('Question');
      expect(labels.unitLabelPlural).toBe('Parts');
      expect(labels.topicLabelPlural).toBe('Questions');
    });

    it('should return Chapter/Section labels for course_material', () => {
      const labels = getDocumentLabels('course_material');

      expect(labels.unitLabel).toBe('Chapter');
      expect(labels.topicLabel).toBe('Section');
      expect(labels.unitLabelPlural).toBe('Chapters');
      expect(labels.topicLabelPlural).toBe('Sections');
    });

    it('should return Section/Item labels for unknown', () => {
      const labels = getDocumentLabels('unknown');

      expect(labels.unitLabel).toBe('Section');
      expect(labels.topicLabel).toBe('Item');
      expect(labels.unitLabelPlural).toBe('Sections');
      expect(labels.topicLabelPlural).toBe('Items');
    });

    it('should default to Unit/Topic labels for null (backward compatibility)', () => {
      const labels = getDocumentLabels(null);

      expect(labels.unitLabel).toBe('Unit');
      expect(labels.topicLabel).toBe('Topic');
      expect(labels.unitLabelPlural).toBe('Units');
      expect(labels.topicLabelPlural).toBe('Topics');
    });

    it('should default to Unit/Topic labels for undefined (backward compatibility)', () => {
      const labels = getDocumentLabels(undefined);

      expect(labels.unitLabel).toBe('Unit');
      expect(labels.topicLabel).toBe('Topic');
      expect(labels.unitLabelPlural).toBe('Units');
      expect(labels.topicLabelPlural).toBe('Topics');
    });

    it('should default to Unit/Topic labels for invalid type', () => {
      const labels = getDocumentLabels('invalid_type' as any);

      expect(labels.unitLabel).toBe('Unit');
      expect(labels.topicLabel).toBe('Topic');
      expect(labels.unitLabelPlural).toBe('Units');
      expect(labels.topicLabelPlural).toBe('Topics');
    });
  });

  describe('getDocumentTypeName', () => {
    it('should return "Academic Syllabus" for academic_syllabus', () => {
      expect(getDocumentTypeName('academic_syllabus')).toBe('Academic Syllabus');
    });

    it('should return "Assignment Brief" for assignment_brief', () => {
      expect(getDocumentTypeName('assignment_brief')).toBe('Assignment Brief');
    });

    it('should return "Exam Paper" for exam_paper', () => {
      expect(getDocumentTypeName('exam_paper')).toBe('Exam Paper');
    });

    it('should return "Course Material" for course_material', () => {
      expect(getDocumentTypeName('course_material')).toBe('Course Material');
    });

    it('should return "Unknown" for unknown', () => {
      expect(getDocumentTypeName('unknown')).toBe('Unknown');
    });

    it('should default to "Academic Syllabus" for null', () => {
      expect(getDocumentTypeName(null)).toBe('Academic Syllabus');
    });

    it('should default to "Academic Syllabus" for undefined', () => {
      expect(getDocumentTypeName(undefined)).toBe('Academic Syllabus');
    });

    it('should default to "Academic Syllabus" for invalid type', () => {
      expect(getDocumentTypeName('invalid' as any)).toBe('Academic Syllabus');
    });
  });

  describe('Backward Compatibility', () => {
    it('should handle legacy courses without document_type gracefully', () => {
      // Simulates existing courses that were created before document_type was added
      const labelsForNull = getDocumentLabels(null);
      const labelsForUndefined = getDocumentLabels(undefined);

      // Both should default to academic syllabus labels
      expect(labelsForNull).toEqual(labelsForUndefined);
      expect(labelsForNull.unitLabel).toBe('Unit');
      expect(labelsForNull.topicLabel).toBe('Topic');
    });
  });

  describe('UI Label Consistency', () => {
    it('should provide both singular and plural forms for each document type', () => {
      const types = ['academic_syllabus', 'assignment_brief', 'exam_paper', 'course_material', 'unknown'];

      types.forEach((type) => {
        const labels = getDocumentLabels(type);

        expect(labels.unitLabel).toBeTruthy();
        expect(labels.topicLabel).toBeTruthy();
        expect(labels.unitLabelPlural).toBeTruthy();
        expect(labels.topicLabelPlural).toBeTruthy();

        // Singular and plural should be different
        expect(labels.unitLabel).not.toBe(labels.unitLabelPlural);
        expect(labels.topicLabel).not.toBe(labels.topicLabelPlural);
      });
    });
  });
});
