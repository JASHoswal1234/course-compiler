import { z } from 'zod';

// Course status enum
export const courseStatusSchema = z.enum(['draft', 'active', 'archived']);
export type CourseStatus = z.infer<typeof courseStatusSchema>;

// Database course type
export interface Course {
  id: string;
  user_id: string;
  title: string;
  description: string | null;
  subject: string | null;
  status: CourseStatus;
  created_at: string;
  updated_at: string;
}

// Create course request
export const createCourseSchema = z.object({
  title: z.string().min(1, 'Title is required').max(200, 'Title must be less than 200 characters'),
  description: z.string().max(1000, 'Description must be less than 1000 characters').optional(),
  subject: z.string().max(100, 'Subject must be less than 100 characters').optional(),
});

export type CreateCourseRequest = z.infer<typeof createCourseSchema>;

// Update course request
export const updateCourseSchema = z.object({
  title: z.string().min(1, 'Title is required').max(200, 'Title must be less than 200 characters').optional(),
  description: z.string().max(1000, 'Description must be less than 1000 characters').nullable().optional(),
  subject: z.string().max(100, 'Subject must be less than 100 characters').nullable().optional(),
  status: courseStatusSchema.optional(),
});

export type UpdateCourseRequest = z.infer<typeof updateCourseSchema>;

// API response types
export interface CreateCourseResponse {
  course: Course;
}

export interface GetCourseResponse {
  course: Course;
}

export interface ListCoursesResponse {
  courses: Course[];
}

export interface UpdateCourseResponse {
  course: Course;
}

export interface DeleteCourseResponse {
  success: true;
}

// API error response
export interface ApiError {
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
}
