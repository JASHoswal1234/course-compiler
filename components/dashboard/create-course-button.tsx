"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CreateCourseModal } from "./create-course-modal";

interface CreateCourseButtonProps {
  variant?: "prominent" | "secondary";
}

export function CreateCourseButton({ variant = "prominent" }: CreateCourseButtonProps) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const router = useRouter();

  const handleCourseCreated = (courseId: string) => {
    setIsModalOpen(false);
    router.refresh();
    // Navigate to course detail page
    router.push(`/dashboard/courses/${courseId}`);
  };

  if (variant === "prominent") {
    return (
      <>
        <button
          onClick={() => setIsModalOpen(true)}
          className="bg-black text-white px-8 py-4 rounded-full text-lg font-medium hover:bg-black/80 transition-all hover:scale-105"
        >
          Create a Course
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

  return (
    <>
      <button
        onClick={() => setIsModalOpen(true)}
        className="border-2 border-black text-black px-6 py-3 rounded-full font-medium hover:bg-black/5 transition-colors"
      >
        + New Course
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
