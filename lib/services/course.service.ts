import { createClient } from '@/lib/supabase/server';
import type { Course, CreateCourseRequest, UpdateCourseRequest } from '@/lib/schemas/course';

export class CourseService {
  /**
   * Get all courses for the authenticated user
   */
  static async listCourses(): Promise<Course[]> {
    const supabase = await createClient();

    const { data, error } = await supabase
      .from('courses')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error listing courses:', {
        message: error.message,
        code: error.code,
        details: error.details,
        hint: error.hint,
      });
      throw new Error(`Failed to fetch courses: ${error.message}`);
    }

    return data as Course[];
  }

  /**
   * Get a single course by ID
   */
  static async getCourse(courseId: string): Promise<Course | null> {
    const supabase = await createClient();

    const { data, error } = await supabase
      .from('courses')
      .select('*')
      .eq('id', courseId)
      .single();

    if (error) {
      if (error.code === 'PGRST116') {
        // Not found
        return null;
      }
      console.error('Error fetching course:', {
        message: error.message,
        code: error.code,
        details: error.details,
        hint: error.hint,
      });
      throw new Error(`Failed to fetch course: ${error.message}`);
    }

    return data as Course;
  }

  /**
   * Create a new course
   */
  static async createCourse(userId: string, data: CreateCourseRequest): Promise<Course> {
    const supabase = await createClient();

    const { data: course, error } = await supabase
      .from('courses')
      .insert({
        user_id: userId,
        title: data.title,
        description: data.description || null,
        subject: data.subject || null,
        status: 'draft',
      })
      .select()
      .single();

    if (error) {
      console.error('Error creating course:', {
        message: error.message,
        code: error.code,
        details: error.details,
        hint: error.hint,
      });
      throw new Error(`Failed to create course: ${error.message}`);
    }

    return course as Course;
  }

  /**
   * Update an existing course
   */
  static async updateCourse(courseId: string, data: UpdateCourseRequest): Promise<Course> {
    const supabase = await createClient();

    const updateData: Record<string, unknown> = {};
    if (data.title !== undefined) updateData.title = data.title;
    if (data.description !== undefined) updateData.description = data.description;
    if (data.subject !== undefined) updateData.subject = data.subject;
    if (data.status !== undefined) updateData.status = data.status;

    const { data: course, error } = await supabase
      .from('courses')
      .update(updateData)
      .eq('id', courseId)
      .select()
      .single();

    if (error) {
      console.error('Error updating course:', {
        message: error.message,
        code: error.code,
        details: error.details,
        hint: error.hint,
      });
      throw new Error(`Failed to update course: ${error.message}`);
    }

    return course as Course;
  }

  /**
   * Delete a course
   */
  static async deleteCourse(courseId: string): Promise<void> {
    const supabase = await createClient();

    const { error } = await supabase
      .from('courses')
      .delete()
      .eq('id', courseId);

    if (error) {
      console.error('Error deleting course:', {
        message: error.message,
        code: error.code,
        details: error.details,
        hint: error.hint,
      });
      throw new Error(`Failed to delete course: ${error.message}`);
    }
  }
}
