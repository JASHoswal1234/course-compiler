"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CreateCourseModal } from "./create-course-modal";

export function CreateCourseButton() {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const router = useRouter();

  const handleCourseCreated = (courseId: string) => {
    setIsModalOpen(false);
    router.refresh();
    // Navigate to course detail page
    router.push(`/dashboard/courses/${courseId}`);
  };

  return (
    <>
      <button
        onClick={() => setIsModalOpen(true)}
        className="bg-black text-white px-6 py-3 rounded-md font-medium hover:bg-gray-800 transition-colors"
      >
        Create Course
      </button>

      {isModalOpen && (
        <CreateCourseModal
          onClose={() => setIsModalOpen(false)}
          onCourseCreated={handleCourseCreated}
        />
      )}
    </>
  );
}
