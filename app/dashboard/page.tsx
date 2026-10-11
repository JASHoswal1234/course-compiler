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
  try {
    courses = await CourseService.listCourses();
  } catch (error) {
    console.error("Failed to fetch courses:", error);
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <DashboardHeader userEmail={user.email || ""} />

      <main className="max-w-7xl mx-auto px-6 py-12">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h2 className="text-3xl font-bold mb-2">My Courses</h2>
            <p className="text-gray-600">
              {courses.length === 0
                ? "Create a course to get started with the Course Compiler"
                : `You have ${courses.length} ${courses.length === 1 ? "course" : "courses"}`}
            </p>
          </div>
          <CreateCourseButton />
        </div>

        <CourseList courses={courses} />
      </main>
    </div>
  );
}
