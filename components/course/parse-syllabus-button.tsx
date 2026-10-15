'use client';

import { useState, useEffect } from 'react';
import { getDocumentLabels } from '@/lib/utils/document-labels';

interface Topic {
  title: string;
  description?: string;
}

interface Unit {
  title: string;
  description?: string;
  topics: Topic[];
}

interface ExtractedSyllabus {
  documentType: 'academic_syllabus' | 'assignment_brief' | 'exam_paper' | 'course_material' | 'unknown';
  courseTitle?: string;
  courseDescription?: string;
  units: Unit[];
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
  const [showingDraft, setShowingDraft] = useState(false);
  const [editedDraft, setEditedDraft] = useState<ExtractedSyllabus | null>(null);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);

  const handleParse = async () => {
    if (!hasDocuments) {
      setError('Please upload and process at least one document first');
      return;
    }

    setParsing(true);
    setError(null);
    setDraft(null);
    setEditedDraft(null);
    setHasUnsavedChanges(false);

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
        setEditedDraft(JSON.parse(JSON.stringify(data.extracted))); // Deep clone
        setHasExisting(data.hasExisting || false);
        setShowingDraft(true);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to parse syllabus');
    } finally {
      setParsing(false);
    }
  };

  const handleSave = async () => {
    if (!editedDraft) return;

    setSaving(true);
    setError(null);

    try {
      const response = await fetch(`/api/courses/${courseId}/structure/save`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editedDraft),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error?.message || 'Failed to save structure');
      }

      setDraft(null);
      setEditedDraft(null);
      setHasExisting(false);
      setShowingDraft(false);
      setHasUnsavedChanges(false);
      onSuccess();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save structure');
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    if (hasUnsavedChanges) {
      if (!confirm('You have unsaved changes. Discard them?')) {
        return;
      }
    }
    setDraft(null);
    setEditedDraft(null);
    setHasExisting(false);
    setShowingDraft(false);
    setError(null);
    setHasUnsavedChanges(false);
  };

  const handleEditUnitTitle = (unitIndex: number, newTitle: string) => {
    if (!editedDraft) return;
    const updated = { ...editedDraft };
    updated.units[unitIndex].title = newTitle;
    setEditedDraft(updated);
    setHasUnsavedChanges(true);
  };

  const handleEditTopicTitle = (unitIndex: number, topicIndex: number, newTitle: string) => {
    if (!editedDraft) return;
    const updated = { ...editedDraft };
    updated.units[unitIndex].topics[topicIndex].title = newTitle;
    setEditedDraft(updated);
    setHasUnsavedChanges(true);
  };

  const handleDeleteUnit = (unitIndex: number) => {
    if (!editedDraft) return;
    const updated = { ...editedDraft };
    updated.units.splice(unitIndex, 1);
    setEditedDraft(updated);
    setHasUnsavedChanges(true);
  };

  const handleDeleteTopic = (unitIndex: number, topicIndex: number) => {
    if (!editedDraft) return;
    const updated = { ...editedDraft };
    updated.units[unitIndex].topics.splice(topicIndex, 1);
    setEditedDraft(updated);
    setHasUnsavedChanges(true);
  };

  const handleToggleDraft = () => {
    setShowingDraft(!showingDraft);
  };

  // Get contextual labels based on document type
  const labels = editedDraft ? getDocumentLabels(editedDraft.documentType) : getDocumentLabels('unknown');

  if (draft && editedDraft) {
    const documentTypeLabels = {
      academic_syllabus: 'Academic Syllabus',
      assignment_brief: 'Assignment/Project Brief',
      exam_paper: 'Exam/Question Paper',
      course_material: 'Course Material',
      unknown: 'Unknown Document Type',
    };

    const documentTypeLabel = documentTypeLabels[draft.documentType] || 'Unknown';
    const totalTopics = editedDraft.units.reduce((sum, u) => sum + u.topics.length, 0);

    return (
      <div className="space-y-4">
        {/* Draft Summary Card */}
        <div className="bg-lavender/20 border-2 border-lavender rounded-xl p-6">
          <div className="flex items-start justify-between mb-4">
            <div className="flex items-start gap-4 flex-1">
              <div className="p-3 bg-lavender rounded-xl border-2 border-lavender">
                <svg
                  className="w-6 h-6 text-black"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                  />
                </svg>
              </div>
              <div className="flex-1">
                <h4 className="font-display font-bold text-xl text-black mb-2">
                  review draft structure.
                </h4>
                <p className="text-sm text-black/70 mb-1">
                  <span className="font-semibold">Type:</span> {documentTypeLabel}
                </p>
                <p className="text-sm text-black/70 mb-1">
                  <span className="font-semibold">Found:</span> {editedDraft.units.length} {labels.unitLabel.toLowerCase()}
                  {editedDraft.units.length !== 1 ? 's' : ''} with {totalTopics} {labels.topicLabel.toLowerCase()}
                  {totalTopics !== 1 ? 's' : ''}
                </p>
                {hasExisting && (
                  <div className="mt-3 flex items-start gap-2 bg-butter/30 border-2 border-butter rounded-lg p-3">
                    <svg className="w-5 h-5 text-black flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                    </svg>
                    <p className="text-xs font-medium text-black">
                      Saving will replace your existing course structure.
                    </p>
                  </div>
                )}
                {hasUnsavedChanges && (
                  <p className="mt-2 text-xs text-black/60 italic">
                    You have unsaved changes
                  </p>
                )}
              </div>
            </div>
            <button
              onClick={handleToggleDraft}
              className="text-black/60 hover:text-black p-2 rounded-lg hover:bg-black/5 transition-colors"
              title={showingDraft ? "Collapse draft" : "Expand draft"}
              aria-label={showingDraft ? "Collapse draft" : "Expand draft"}
            >
              <svg 
                className={`w-5 h-5 transition-transform ${showingDraft ? 'rotate-180' : ''}`}
                fill="none" 
                stroke="currentColor" 
                viewBox="0 0 24 24"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            </button>
          </div>

          {/* Action Buttons */}
          <div className="flex gap-3">
            <button
              onClick={handleSave}
              disabled={saving || editedDraft.units.length === 0}
              className="px-6 py-3 bg-black text-white rounded-full text-sm font-medium hover:bg-black/80 disabled:opacity-50 disabled:cursor-not-allowed transition-all hover:scale-105"
              aria-label={saving ? 'Saving structure' : hasExisting ? 'Replace existing structure' : 'Save structure'}
            >
              {saving ? (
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
                  Saving...
                </span>
              ) : hasExisting ? 'Replace Structure' : 'Save Structure'}
            </button>
            <button
              onClick={handleCancel}
              disabled={saving}
              className="px-6 py-3 bg-white border-2 border-black/20 rounded-full text-sm font-medium hover:bg-black/5 disabled:opacity-50 transition-colors"
              aria-label="Cancel and discard draft"
            >
              Cancel
            </button>
          </div>
        </div>

        {/* Expandable Draft Preview */}
        {showingDraft && (
          <div className="bg-white rounded-xl border-2 border-black/10 p-6 space-y-4">
            <div className="flex items-center justify-between mb-4">
              <h5 className="font-semibold text-black">Draft Structure</h5>
              <p className="text-xs text-black/50">Click titles to edit, or delete items</p>
            </div>

            {editedDraft.units.length === 0 ? (
              <div className="text-center py-8 text-black/50">
                <p>No units in draft. Parse documents again or cancel.</p>
              </div>
            ) : (
              <div className="space-y-4">
                {editedDraft.units.map((unit, unitIndex) => (
                  <div
                    key={unitIndex}
                    className="border-2 border-black/10 rounded-xl p-4 hover:border-black/20 transition-colors"
                  >
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="text-xs font-semibold text-black/50 uppercase">
                            {labels.unitLabel} {unitIndex + 1}
                          </span>
                        </div>
                        <input
                          type="text"
                          value={unit.title}
                          onChange={(e) => handleEditUnitTitle(unitIndex, e.target.value)}
                          className="w-full px-3 py-2 border-2 border-black/10 rounded-lg focus:outline-none focus:border-black focus:ring-2 focus:ring-black/10 font-semibold"
                          placeholder={`${labels.unitLabel} title`}
                          aria-label={`Edit ${labels.unitLabel.toLowerCase()} ${unitIndex + 1} title`}
                        />
                        {unit.description && (
                          <p className="text-sm text-black/60 mt-2 px-3">{unit.description}</p>
                        )}
                      </div>
                      <button
                        onClick={() => {
                          if (confirm(`Delete "${unit.title}" and all its ${labels.topicLabel.toLowerCase()}s?`)) {
                            handleDeleteUnit(unitIndex);
                          }
                        }}
                        className="ml-3 p-2 text-black/40 hover:text-coral hover:bg-coral/10 rounded-lg transition-colors"
                        title={`Delete ${labels.unitLabel.toLowerCase()}`}
                        aria-label={`Delete ${labels.unitLabel.toLowerCase()} ${unitIndex + 1}`}
                      >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                          />
                        </svg>
                      </button>
                    </div>

                    {/* Topics */}
                    <div className="ml-4 mt-3 space-y-2">
                      {unit.topics.length === 0 ? (
                        <p className="text-sm text-black/40 italic px-3 py-2">
                          No {labels.topicLabel.toLowerCase()}s in this {labels.unitLabel.toLowerCase()}
                        </p>
                      ) : (
                        unit.topics.map((topic, topicIndex) => (
                          <div
                            key={topicIndex}
                            className="flex items-start gap-2 p-2 rounded-lg hover:bg-black/5 transition-colors"
                          >
                            <div className="flex-1">
                              <input
                                type="text"
                                value={topic.title}
                                onChange={(e) => handleEditTopicTitle(unitIndex, topicIndex, e.target.value)}
                                className="w-full px-2 py-1 border border-black/10 rounded focus:outline-none focus:border-black text-sm"
                                placeholder={`${labels.topicLabel} title`}
                                aria-label={`Edit ${labels.topicLabel.toLowerCase()} ${topicIndex + 1} title`}
                              />
                              {topic.description && (
                                <p className="text-xs text-black/60 mt-1 px-2">{topic.description}</p>
                              )}
                            </div>
                            <button
                              onClick={() => {
                                if (confirm(`Delete "${topic.title}"?`)) {
                                  handleDeleteTopic(unitIndex, topicIndex);
                                }
                              }}
                              className="p-1 text-black/40 hover:text-coral hover:bg-coral/10 rounded transition-colors"
                              title={`Delete ${labels.topicLabel.toLowerCase()}`}
                              aria-label={`Delete ${labels.topicLabel.toLowerCase()} ${topicIndex + 1}`}
                            >
                              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  strokeWidth={2}
                                  d="M6 18L18 6M6 6l12 12"
                                />
                              </svg>
                            </button>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Error Message */}
        {error && (
          <div className="bg-coral/20 border-2 border-coral rounded-xl p-4" role="alert">
            <div className="flex items-start gap-3">
              <svg className="w-5 h-5 text-coral flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <p className="text-sm text-black font-medium flex-1">{error}</p>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <button
        onClick={handleParse}
        disabled={parsing || !hasDocuments}
        className={`px-6 py-3 rounded-full font-medium transition-all ${
          parsing || !hasDocuments
            ? 'bg-black/10 text-black/40 cursor-not-allowed'
            : 'bg-black text-white hover:bg-black/80 hover:scale-105'
        }`}
        aria-label={parsing ? 'Parsing syllabus' : 'Parse syllabus from documents'}
      >
        {parsing ? (
          <span className="flex items-center gap-2">
            <svg className="animate-spin h-5 w-5" fill="none" viewBox="0 0 24 24">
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
            Parsing...
          </span>
        ) : (
          <span className="flex items-center gap-2">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
            </svg>
            Parse Syllabus
          </span>
        )}
      </button>

      {error && (
        <div className="bg-coral/20 border-2 border-coral rounded-xl p-4" role="alert">
          <div className="flex items-start gap-3">
            <svg className="w-5 h-5 text-coral flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <p className="text-sm text-black font-medium flex-1">{error}</p>
          </div>
        </div>
      )}

      {!hasDocuments && (
        <p className="text-xs text-black/50 px-1">
          Upload and process documents first
        </p>
      )}
    </div>
  );
}
