import Link from "next/link";
import type { Course } from "@/lib/schemas/course";

interface CourseListProps {
  courses: Course[];
}

const pastelColors = [
  { bg: "bg-mint", border: "border-mint", label: "bg-mint/20" },
  { bg: "bg-sky", border: "border-sky", label: "bg-sky/20" },
  { bg: "bg-lavender", border: "border-lavender", label: "bg-lavender/20" },
  { bg: "bg-peach", border: "border-peach", label: "bg-peach/20" },
  { bg: "bg-butter", border: "border-butter", label: "bg-butter/20" },
  { bg: "bg-coral", border: "border-coral", label: "bg-coral/20" },
];

const rotations = ["rotate-[-2deg]", "rotate-[1deg]", "rotate-[-1deg]", "rotate-[2deg]", "rotate-[0deg]"];

export function CourseList({ courses }: CourseListProps) {
  if (courses.length === 0) {
    return null;
  }

  return (
    <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-8">
      {courses.map((course, index) => {
        const colorScheme = pastelColors[index % pastelColors.length];
        const rotation = rotations[index % rotations.length];
        
        // Format dates
        const createdDate = new Date(course.created_at);
        const updatedDate = new Date(course.updated_at);
        const isRecentlyUpdated = 
          (Date.now() - updatedDate.getTime()) < 24 * 60 * 60 * 1000; // within 24 hours

        return (
          <Link
            key={course.id}
            href={`/dashboard/courses/${course.id}`}
            className={`${colorScheme.bg} ${rotation} rounded-2xl shadow-lg p-6 hover:shadow-xl hover:scale-105 transition-all group`}
          >
            {/* Status Badge */}
            <div className="flex items-start justify-between mb-4">
              <span
                className={`text-xs font-medium px-3 py-1 rounded-full border-2 ${
                  course.status === "active"
                    ? "bg-white border-black/20 text-black"
                    : course.status === "archived"
                    ? "bg-black/10 border-black/20 text-black/60"
                    : "bg-white/50 border-black/20 text-black/70"
                }`}
              >
                {course.status}
              </span>
              
              {isRecentlyUpdated && (
                <span className="text-xs font-medium px-3 py-1 rounded-full bg-white/80 border-2 border-black/20">
                  Updated recently
                </span>
              )}
            </div>

            {/* Course Title */}
            <h3 className="text-2xl font-bold mb-3 line-clamp-2 group-hover:underline">
              {course.title}
            </h3>

            {/* Subject Tag */}
            {course.subject && (
              <div className="mb-3">
                <span className={`inline-block text-sm font-medium px-3 py-1 rounded-full ${colorScheme.label} border-2 border-black/10`}>
                  {course.subject}
                </span>
              </div>
            )}

            {/* Description */}
            {course.description && (
              <p className="text-sm text-black/70 mb-4 line-clamp-3">
                {course.description}
              </p>
            )}

            {/* Footer */}
            <div className="flex items-center justify-between pt-4 border-t-2 border-black/10">
              <span className="text-xs text-black/60">
                Created {createdDate.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
              </span>
              <svg
                className="w-5 h-5 text-black/60 group-hover:translate-x-1 transition-transform"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </div>
          </Link>
        );
      })}
    </div>
  );
}
