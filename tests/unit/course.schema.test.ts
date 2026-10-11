import { describe, it, expect } from 'vitest'
import { createCourseSchema, updateCourseSchema } from '@/lib/schemas/course'

describe('Course Schema Validation', () => {
  describe('createCourseSchema', () => {
    it('should validate a valid course with all fields', () => {
      const validCourse = {
        title: 'Operating Systems',
        description: 'A comprehensive course on OS concepts',
        subject: 'Computer Science',
      }

      const result = createCourseSchema.safeParse(validCourse)
      expect(result.success).toBe(true)
    })

    it('should validate a course with only required fields', () => {
      const minimalCourse = {
        title: 'Operating Systems',
      }

      const result = createCourseSchema.safeParse(minimalCourse)
      expect(result.success).toBe(true)
    })

    it('should reject a course without title', () => {
      const invalidCourse = {
        description: 'A course without a title',
      }

      const result = createCourseSchema.safeParse(invalidCourse)
      expect(result.success).toBe(false)
    })

    it('should reject a course with empty title', () => {
      const invalidCourse = {
        title: '',
      }

      const result = createCourseSchema.safeParse(invalidCourse)
      expect(result.success).toBe(false)
    })

    it('should reject a course with title exceeding 200 characters', () => {
      const invalidCourse = {
        title: 'a'.repeat(201),
      }

      const result = createCourseSchema.safeParse(invalidCourse)
      expect(result.success).toBe(false)
    })

    it('should reject a course with description exceeding 1000 characters', () => {
      const invalidCourse = {
        title: 'Valid Title',
        description: 'a'.repeat(1001),
      }

      const result = createCourseSchema.safeParse(invalidCourse)
      expect(result.success).toBe(false)
    })

    it('should reject a course with subject exceeding 100 characters', () => {
      const invalidCourse = {
        title: 'Valid Title',
        subject: 'a'.repeat(101),
      }

      const result = createCourseSchema.safeParse(invalidCourse)
      expect(result.success).toBe(false)
    })
  })

  describe('updateCourseSchema', () => {
    it('should allow updating only title', () => {
      const update = {
        title: 'Updated Title',
      }

      const result = updateCourseSchema.safeParse(update)
      expect(result.success).toBe(true)
    })

    it('should allow updating only description', () => {
      const update = {
        description: 'Updated description',
      }

      const result = updateCourseSchema.safeParse(update)
      expect(result.success).toBe(true)
    })

    it('should allow setting description to null', () => {
      const update = {
        description: null,
      }

      const result = updateCourseSchema.safeParse(update)
      expect(result.success).toBe(true)
    })

    it('should allow updating status', () => {
      const update = {
        status: 'active' as const,
      }

      const result = updateCourseSchema.safeParse(update)
      expect(result.success).toBe(true)
    })

    it('should allow empty update object', () => {
      const update = {}

      const result = updateCourseSchema.safeParse(update)
      expect(result.success).toBe(true)
    })

    it('should reject invalid status', () => {
      const update = {
        status: 'invalid',
      }

      const result = updateCourseSchema.safeParse(update)
      expect(result.success).toBe(false)
    })
  })
})
