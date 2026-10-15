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
    <div className="bg-white rounded-2xl border-2 border-black/10 shadow-lg p-6">
      <h3 className="text-lg font-display font-bold mb-4">actions.</h3>
      <div className="space-y-3">
        <button className="w-full px-4 py-3 border-2 border-black/20 rounded-xl hover:bg-black/5 transition-colors text-sm font-medium">
          Edit Course Info
        </button>
        <button
          onClick={() => setShowConfirm(true)}
          disabled={deleting}
          className="w-full px-4 py-3 border-2 border-coral text-black rounded-xl hover:bg-coral/10 transition-colors text-sm font-medium disabled:opacity-50"
        >
          {deleting ? "Deleting..." : "Delete Course"}
        </button>
      </div>

      {showConfirm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl border-2 border-black/10 shadow-2xl w-full max-w-md p-8">
            <h3 className="text-2xl font-display font-bold mb-3">delete course?</h3>
            <p className="text-black/70 mb-6">
              This will permanently delete "{course.title}" and all associated documents and content. This action cannot be undone.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setShowConfirm(false)}
                disabled={deleting}
                className="flex-1 px-4 py-3 border-2 border-black/20 rounded-xl font-medium hover:bg-black/5 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleDelete}
                disabled={deleting}
                className="flex-1 bg-coral text-black px-4 py-3 rounded-xl font-medium hover:bg-coral/80 transition-colors disabled:bg-black/20"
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
