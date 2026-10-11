"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { Course } from "@/lib/schemas/course";

interface CourseActionsProps {
  course: Course;
}

export function CourseActions({ course }: CourseActionsProps) {
  const [deleting, setDeleting] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const router = useRouter();

  const handleDelete = async () => {
    setDeleting(true);

    try {
      const response = await fetch(`/api/courses/${course.id}`, {
        method: "DELETE",
      });

      if (!response.ok) {
        throw new Error("Failed to delete course");
      }

      router.push("/dashboard");
      router.refresh();
    } catch (error) {
      console.error("Error deleting course:", error);
      alert("Failed to delete course");
      setDeleting(false);
      setShowConfirm(false);
    }
  };

  return (
    <div className="bg-white rounded-lg border-2 border-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] p-6">
      <h3 className="text-lg font-semibold mb-4">Actions</h3>
      <div className="space-y-3">
        <button className="w-full px-4 py-2 border-2 border-black rounded-md hover:bg-gray-50 transition-colors text-sm font-medium">
          Edit Course
        </button>
        <button
          onClick={() => setShowConfirm(true)}
          disabled={deleting}
          className="w-full px-4 py-2 border-2 border-red-500 text-red-600 rounded-md hover:bg-red-50 transition-colors text-sm font-medium disabled:opacity-50"
        >
          {deleting ? "Deleting..." : "Delete Course"}
        </button>
      </div>

      {showConfirm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg border-2 border-black shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] w-full max-w-md p-6">
            <h3 className="text-xl font-bold mb-2">Delete Course?</h3>
            <p className="text-gray-600 mb-6">
              This will permanently delete "{course.title}" and all associated documents and content. This action cannot be undone.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setShowConfirm(false)}
                disabled={deleting}
                className="flex-1 px-4 py-2 border-2 border-black rounded-md font-medium hover:bg-gray-50 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleDelete}
                disabled={deleting}
                className="flex-1 bg-red-600 text-white px-4 py-2 rounded-md font-medium hover:bg-red-700 transition-colors disabled:bg-gray-400"
              >
                {deleting ? "Deleting..." : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
