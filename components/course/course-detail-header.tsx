import Link from "next/link";
import type { Course } from "@/lib/schemas/course";

interface CourseDetailHeaderProps {
  course: Course;
}

export function CourseDetailHeader({ course }: CourseDetailHeaderProps) {
  return (
    <div>
      <Link
        href="/dashboard"
        className="inline-flex items-center text-sm text-gray-600 hover:text-black mb-4"
      >
        <svg
          className="w-4 h-4 mr-1"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M15 19l-7-7 7-7"
          />
        </svg>
        Back to Dashboard
      </Link>

      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-4xl font-bold mb-2">{course.title}</h1>
          {course.description && (
            <p className="text-gray-600 max-w-3xl">{course.description}</p>
          )}
        </div>
      </div>
    </div>
  );
}
