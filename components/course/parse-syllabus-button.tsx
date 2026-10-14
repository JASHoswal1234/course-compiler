'use client';

import { useState } from 'react';

interface ExtractedSyllabus {
  documentType: 'academic_syllabus' | 'assignment_brief' | 'exam_paper' | 'course_material' | 'unknown';
  courseTitle?: string;
  courseDescription?: string;
  units: Array<{
    title: string;
    description?: string;
    topics: Array<{
      title: string;
      description?: string;
    }>;
  }>;
}

interface ParseSyllabusButtonProps {
  courseId: string;
  hasDocuments: boolean;
  onSuccess: () => void;
}

export function ParseSyllabusButton({
  courseId,
  hasDocuments,
  onSuccess,
}: ParseSyllabusButtonProps) {
  const [parsing, setParsing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [draft, setDraft] = useState<ExtractedSyllabus | null>(null);
  const [hasExisting, setHasExisting] = useState(false);

  const handleParse = async () => {
    if (!hasDocuments) {
      setError('Please upload and process at least one document first');
      return;
    }

    setParsing(true);
    setError(null);
    setDraft(null);

    try {
      const response = await fetch(`/api/courses/${courseId}/syllabus/parse`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error?.message || 'Failed to parse syllabus');
      }

      if (data.status === 'draft') {
        setDraft(data.extracted);
        setHasExisting(data.hasExisting || false);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to parse syllabus');
    } finally {
      setParsing(false);
    }
  };

  const handleSave = async () => {
    if (!draft) return;

    setSaving(true);
    setError(null);

    try {
      const response = await fetch(`/api/courses/${courseId}/structure/save`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(draft),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error?.message || 'Failed to save structure');
      }

      setDraft(null);
      setHasExisting(false);
      onSuccess();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save structure');
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    setDraft(null);
    setHasExisting(false);
    setError(null);
  };

  if (draft) {
    const documentTypeLabels = {
      academic_syllabus: 'Academic Syllabus',
      assignment_brief: 'Assignment/Project Brief',
      exam_paper: 'Exam/Question Paper',
      course_material: 'Course Material',
      unknown: 'Unknown Document Type',
    };

    const documentTypeLabel = documentTypeLabels[draft.documentType] || 'Unknown';

    return (
      <div className="space-y-3">
        <div className="bg-yellow-50 border-2 border-yellow-400 rounded-lg p-4">
          <div className="flex items-start gap-3">
            <svg
              className="w-6 h-6 text-yellow-600 flex-shrink-0 mt-0.5"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
              />
            </svg>
            <div className="flex-1">
              <h4 className="font-semibold text-yellow-900 mb-1">Draft Structure Ready</h4>
              <p className="text-sm text-yellow-800 mb-1">
                <span className="font-medium">Document Type:</span> {documentTypeLabel}
              </p>
              <p className="text-sm text-yellow-800 mb-2">
                Extracted {draft.units.length} sections with{' '}
                {draft.units.reduce((sum, u) => sum + u.topics.length, 0)} items.
                {hasExisting && (
                  <span className="font-medium"> Saving will replace your existing structure.</span>
                )}
              </p>
              <div className="flex gap-2">
                <button
                  onClick={handleSave}
                  disabled={saving}
                  className="px-4 py-2 bg-black text-white rounded-md text-sm font-medium hover:bg-gray-800 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {saving ? 'Saving...' : hasExisting ? 'Replace Structure' : 'Save Structure'}
                </button>
                <button
                  onClick={handleCancel}
                  disabled={saving}
                  className="px-4 py-2 bg-white border-2 border-gray-300 rounded-md text-sm font-medium hover:bg-gray-50 disabled:opacity-50"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
        {error && (
          <div className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-md p-2">
            {error}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <button
        onClick={handleParse}
        disabled={parsing || !hasDocuments}
        className={`px-4 py-2 rounded-md font-medium transition-colors ${
          parsing || !hasDocuments
            ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
            : 'bg-black text-white hover:bg-gray-800'
        }`}
      >
        {parsing ? (
          <span className="flex items-center gap-2">
            <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
              <circle
                className="opacity-25"
                cx="12"
                cy="12"
                r="10"
                stroke="currentColor"
                strokeWidth="4"
              />
              <path
                className="opacity-75"
                fill="currentColor"
                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
              />
            </svg>
            Parsing Syllabus...
          </span>
        ) : (
          'Parse Syllabus'
        )}
      </button>

      {error && (
        <div className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-md p-2">
          {error}
        </div>
      )}

      {!hasDocuments && (
        <p className="text-xs text-gray-500">
          Upload and process a syllabus document first
        </p>
      )}
    </div>
  );
}
