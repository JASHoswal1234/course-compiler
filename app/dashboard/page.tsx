import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { CourseService } from "@/lib/services/course.service";
import { DashboardHeader } from "@/components/dashboard/dashboard-header";
import { CourseList } from "@/components/dashboard/course-list";
import { CreateCourseButton } from "@/components/dashboard/create-course-button";
import type { Course } from "@/lib/schemas/course";

export default async function DashboardPage() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/auth/signin");
  }

  // Fetch courses
  let courses: Course[] = [];
  let error: string | null = null;
  
  try {
    courses = await CourseService.listCourses();
  } catch (err) {
    console.error("Failed to fetch courses:", err);
    error = "Unable to load courses. Please try again.";
  }

  return (
    <div className="min-h-screen bg-white">
      <DashboardHeader userEmail={user.email || ""} />

      <main className="max-w-7xl mx-auto px-6 py-16">
        {/* Welcome Section */}
        <div className="text-center mb-16 max-w-3xl mx-auto">
          <h1 className="text-5xl sm:text-6xl lg:text-7xl font-display font-bold mb-6">
            make room to learn.
          </h1>
          <p className="text-xl sm:text-2xl text-black/70 mb-8">
            Your courses, source materials, and notes—organized in one place.
          </p>
          <CreateCourseButton variant="prominent" />
        </div>

        {/* Error State */}
        {error && (
          <div className="mb-8 p-4 bg-coral/20 border-2 border-coral rounded-xl text-center">
            <p className="text-black/80">{error}</p>
          </div>
        )}

        {/* Courses Section */}
        {courses.length > 0 && (
          <div className="mb-12">
            <div className="flex items-center justify-between mb-8">
              <div>
                <h2 className="text-3xl font-display font-bold mb-2">your courses.</h2>
                <p className="text-black/60">
                  {courses.length} {courses.length === 1 ? "course" : "courses"}
                </p>
              </div>
              <CreateCourseButton variant="secondary" />
            </div>
            
            <CourseList courses={courses} />
          </div>
        )}

        {/* Empty State */}
        {courses.length === 0 && !error && (
          <div className="text-center py-16">
            <div className="max-w-md mx-auto">
              <div className="w-32 h-32 bg-butter/30 rounded-full flex items-center justify-center mx-auto mb-6">
                <div className="text-center text-sm text-black/40 p-4">
                  [illustration-empty-state.png]
                  <br/>
                  <span className="text-xs">Figure with open book</span>
                </div>
              </div>
              <h3 className="text-2xl font-display font-bold mb-3">
                ready to start?
              </h3>
              <p className="text-black/70 mb-8">
                Create your first course to begin organizing your learning materials.
              </p>
              <CreateCourseButton variant="prominent" />
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
