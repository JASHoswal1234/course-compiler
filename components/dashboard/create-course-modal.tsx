"use client";

import { useState } from "react";
import type { CreateCourseRequest } from "@/lib/schemas/course";

interface CreateCourseModalProps {
  onClose: () => void;
  onCourseCreated: (courseId: string) => void;
}

export function CreateCourseModal({ onClose, onCourseCreated }: CreateCourseModalProps) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [subject, setSubject] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const payload: CreateCourseRequest = {
        title,
        description: description || undefined,
        subject: subject || undefined,
      };

      const response = await fetch("/api/courses", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.error?.message || "Failed to create course");
        return;
      }

      onCourseCreated(data.course.id);
    } catch (err) {
      setError("An unexpected error occurred");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div 
      className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50"
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-course-title"
    >
      <div className="bg-white rounded-2xl border-2 border-black/10 shadow-2xl w-full max-w-lg">
        <div className="p-8">
          <div className="flex items-center justify-between mb-6">
            <h2 id="create-course-title" className="text-3xl font-display font-bold">create a course.</h2>
            <button
              onClick={onClose}
              disabled={loading}
              className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-black/5 transition-colors disabled:opacity-50"
              aria-label="Close dialog"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5" noValidate>
            {error && (
              <div className="bg-coral/20 border-2 border-coral rounded-xl text-black p-4" role="alert">
                <div className="flex items-start gap-3">
                  <svg className="w-5 h-5 text-coral flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <p className="text-sm font-medium flex-1">{error}</p>
                </div>
              </div>
            )}

            <div>
              <label htmlFor="title" className="block text-sm font-semibold mb-2">
                Course Title *
              </label>
              <input
                id="title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
                maxLength={200}
                disabled={loading}
                className="w-full px-4 py-3 border-2 border-black/20 rounded-xl focus:outline-none focus:border-black focus:ring-2 focus:ring-black/10 transition-colors disabled:opacity-50 disabled:bg-black/5"
                placeholder="e.g., Operating Systems"
                aria-required="true"
                aria-invalid={error && !title.trim() ? "true" : "false"}
              />
            </div>

            <div>
              <label htmlFor="subject" className="block text-sm font-semibold mb-2">
                Subject
              </label>
              <input
                id="subject"
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                maxLength={100}
                disabled={loading}
                className="w-full px-4 py-3 border-2 border-black/20 rounded-xl focus:outline-none focus:border-black focus:ring-2 focus:ring-black/10 transition-colors disabled:opacity-50 disabled:bg-black/5"
                placeholder="e.g., Computer Science"
              />
            </div>

            <div>
              <label htmlFor="description" className="block text-sm font-semibold mb-2">
                Description
              </label>
              <textarea
                id="description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                maxLength={1000}
                rows={4}
                disabled={loading}
                className="w-full px-4 py-3 border-2 border-black/20 rounded-xl focus:outline-none focus:border-black focus:ring-2 focus:ring-black/10 transition-colors resize-none disabled:opacity-50 disabled:bg-black/5"
                placeholder="Optional description of your course"
              />
            </div>

            <div className="flex gap-3 pt-4">
              <button
                type="button"
                onClick={onClose}
                disabled={loading}
                className="flex-1 px-6 py-3 border-2 border-black/20 rounded-full font-medium hover:bg-black/5 transition-colors disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading || !title.trim()}
                className="flex-1 bg-black text-white px-6 py-3 rounded-full font-medium hover:bg-black/80 transition-all disabled:bg-black/30 disabled:cursor-not-allowed"
              >
                {loading ? "Creating..." : "Create Course"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
