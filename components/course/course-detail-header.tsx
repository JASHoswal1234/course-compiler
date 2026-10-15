import Link from "next/link";
import type { Course } from "@/lib/schemas/course";

interface CourseDetailHeaderProps {
  course: Course;
}

export function CourseDetailHeader({ course }: CourseDetailHeaderProps) {
  return (
    <div>
      {/* Breadcrumb */}
      <Link
        href="/dashboard"
        className="inline-flex items-center text-sm text-black/60 hover:text-black mb-6 transition-colors group"
      >
        <svg
          className="w-4 h-4 mr-2 group-hover:-translate-x-1 transition-transform"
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
        Back to Courses
      </Link>

      {/* Header */}
      <div>
        <h1 className="text-5xl sm:text-6xl font-display font-bold mb-4">
          {course.title}
        </h1>
        {course.description && (
          <p className="text-xl text-black/70 max-w-3xl leading-relaxed">
            {course.description}
          </p>
        )}
      </div>
    </div>
  );
}
