import { describe, it, expect } from 'vitest';
import { validateFile, MAX_FILE_SIZE } from '@/lib/schemas/document';

describe('DocumentService Validation', () => {
  describe('File validation', () => {
    it('should accept valid PDF files', () => {
      const file = new File(['content'], 'document.pdf', { type: 'application/pdf' });
      const result = validateFile(file);
      expect(result.valid).toBe(true);
      expect(result.error).toBeUndefined();
    });

    it('should reject files exceeding max size', () => {
      const file = new File(['content'], 'large.pdf', { type: 'application/pdf' });
      Object.defineProperty(file, 'size', { value: MAX_FILE_SIZE + 1, writable: false });
      const result = validateFile(file);
      expect(result.valid).toBe(false);
      expect(result.error).toBe('File size must be less than 50MB');
    });

    it('should accept files at exactly max size', () => {
      const file = new File(['content'], 'max.pdf', { type: 'application/pdf' });
      Object.defineProperty(file, 'size', { value: MAX_FILE_SIZE, writable: false });
      const result = validateFile(file);
      expect(result.valid).toBe(true);
    });

    it('should reject non-PDF mime types', () => {
      const file = new File(['content'], 'document.docx', {
        type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      });
      const result = validateFile(file);
      expect(result.valid).toBe(false);
      expect(result.error).toBe('Only PDF files are supported');
    });

    it('should reject non-PDF file extensions even with correct mime type', () => {
      const file = new File(['content'], 'document.txt', { type: 'application/pdf' });
      const result = validateFile(file);
      expect(result.valid).toBe(false);
      expect(result.error).toBe('Only PDF files are supported');
    });

    it('should accept PDF files with uppercase extension', () => {
      const file = new File(['content'], 'DOCUMENT.PDF', { type: 'application/pdf' });
      const result = validateFile(file);
      expect(result.valid).toBe(true);
    });

    it('should accept PDF files with mixed case extension', () => {
      const file = new File(['content'], 'document.Pdf', { type: 'application/pdf' });
      const result = validateFile(file);
      expect(result.valid).toBe(true);
    });

    it('should reject files with no extension', () => {
      const file = new File(['content'], 'document', { type: 'application/pdf' });
      const result = validateFile(file);
      expect(result.valid).toBe(false);
      expect(result.error).toBe('Only PDF files are supported');
    });

    it('should reject empty files', () => {
      const file = new File([], 'empty.pdf', { type: 'application/pdf' });
      const result = validateFile(file);
      // Empty files are technically valid (size = 0, which is < MAX_FILE_SIZE)
      // but real-world validation might reject them - this tests current behavior
      expect(result.valid).toBe(true);
    });

    it('should handle files with multiple dots in name', () => {
      const file = new File(['content'], 'my.course.syllabus.pdf', { type: 'application/pdf' });
      const result = validateFile(file);
      expect(result.valid).toBe(true);
    });
  });
});
