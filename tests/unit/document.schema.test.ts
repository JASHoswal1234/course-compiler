import { describe, it, expect } from 'vitest'
import { validateFile, MAX_FILE_SIZE } from '@/lib/schemas/document'

describe('Document Validation', () => {
  describe('validateFile', () => {
    it('should accept a valid PDF file', () => {
      const file = new File(['content'], 'test.pdf', { type: 'application/pdf' })
      const result = validateFile(file)
      expect(result.valid).toBe(true)
      expect(result.error).toBeUndefined()
    })

    it('should reject a file exceeding max size', () => {
      // Create a mock file with size property set above MAX_FILE_SIZE
      // We don't need to actually allocate 50MB+ of memory for this test
      const file = new File(['content'], 'large.pdf', { type: 'application/pdf' })
      // Override the size property to simulate a large file
      Object.defineProperty(file, 'size', { value: MAX_FILE_SIZE + 1, writable: false })
      const result = validateFile(file)
      expect(result.valid).toBe(false)
      expect(result.error).toContain('File size must be less than')
    })

    it('should reject non-PDF mime types', () => {
      const file = new File(['content'], 'test.docx', {
        type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      })
      const result = validateFile(file)
      expect(result.valid).toBe(false)
      expect(result.error).toContain('Only PDF files are supported')
    })

    it('should reject non-PDF file extensions', () => {
      const file = new File(['content'], 'test.txt', { type: 'application/pdf' })
      const result = validateFile(file)
      expect(result.valid).toBe(false)
      expect(result.error).toContain('Only PDF files are supported')
    })

    it('should accept PDF with uppercase extension', () => {
      const file = new File(['content'], 'test.PDF', { type: 'application/pdf' })
      const result = validateFile(file)
      expect(result.valid).toBe(true)
    })

    it('should handle files without extension', () => {
      const file = new File(['content'], 'test', { type: 'application/pdf' })
      const result = validateFile(file)
      expect(result.valid).toBe(false)
      expect(result.error).toContain('Only PDF files are supported')
    })
  })
})
