'use client';

import { useState, useEffect } from 'react';
import { getDocumentLabels } from '@/lib/utils/document-labels';

interface Topic {
  id: string;
  title: string;
  description: string | null;
  orderIndex: number;
}

interface Unit {
  id: string;
  title: string;
  description: string | null;
  orderIndex: number;
  topics: Topic[];
}

interface CourseStructureProps {
  courseId: string;
  initialUnits: Unit[];
  documentType?: string | null;
  onRefresh: () => void;
}

export function CourseStructure({ courseId, initialUnits, documentType, onRefresh }: CourseStructureProps) {
  const [units, setUnits] = useState<Unit[]>(initialUnits);
  const [editingUnitId, setEditingUnitId] = useState<string | null>(null);
  const [editingTopicId, setEditingTopicId] = useState<string | null>(null);
  const [editingTitle, setEditingTitle] = useState('');
  const [saving, setSaving] = useState(false);
  const [addingUnit, setAddingUnit] = useState(false);
  const [addingTopicToUnit, setAddingTopicToUnit] = useState<string | null>(null);
  const [newItemTitle, setNewItemTitle] = useState('');

  // Get contextual labels based on document type
  const labels = getDocumentLabels(documentType);

  // Update local state when initialUnits changes
  useEffect(() => {
    setUnits(initialUnits);
  }, [initialUnits]);

  const handleEditUnit = (unit: Unit) => {
    setEditingUnitId(unit.id);
    setEditingTitle(unit.title);
  };

  const handleEditTopic = (topic: Topic) => {
    setEditingTopicId(topic.id);
    setEditingTitle(topic.title);
  };

  const handleSaveUnit = async (unitId: string) => {
    setSaving(true);
    try {
      const response = await fetch(`/api/units/${unitId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: editingTitle }),
      });

      if (!response.ok) throw new Error('Failed to update unit');

      setEditingUnitId(null);
      onRefresh();
    } catch (error) {
      alert(error instanceof Error ? error.message : 'Failed to update unit');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveTopic = async (topicId: string) => {
    setSaving(true);
    try {
      const response = await fetch(`/api/topics/${topicId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: editingTitle }),
      });

      if (!response.ok) throw new Error('Failed to update topic');

      setEditingTopicId(null);
      onRefresh();
    } catch (error) {
      alert(error instanceof Error ? error.message : 'Failed to update topic');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteUnit = async (unitId: string, unitTitle: string) => {
    if (!confirm(`Delete unit "${unitTitle}" and all its topics?`)) return;

    try {
      const response = await fetch(`/api/units/${unitId}`, { method: 'DELETE' });
      if (!response.ok) throw new Error('Failed to delete unit');
      onRefresh();
    } catch (error) {
      alert(error instanceof Error ? error.message : 'Failed to delete unit');
    }
  };

  const handleDeleteTopic = async (topicId: string, topicTitle: string) => {
    if (!confirm(`Delete topic "${topicTitle}"?`)) return;

    try {
      const response = await fetch(`/api/topics/${topicId}`, { method: 'DELETE' });
      if (!response.ok) throw new Error('Failed to delete topic');
      onRefresh();
    } catch (error) {
      alert(error instanceof Error ? error.message : 'Failed to delete topic');
    }
  };

  const handleAddUnit = async () => {
    if (!newItemTitle.trim()) return;

    setSaving(true);
    try {
      const response = await fetch(`/api/courses/${courseId}/units`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: newItemTitle,
          order_index: units.length,
        }),
      });

      if (!response.ok) throw new Error('Failed to create unit');

      setAddingUnit(false);
      setNewItemTitle('');
      onRefresh();
    } catch (error) {
      alert(error instanceof Error ? error.message : 'Failed to create unit');
    } finally {
      setSaving(false);
    }
  };

  const handleAddTopic = async (unitId: string) => {
    if (!newItemTitle.trim()) return;

    const unit = units.find((u) => u.id === unitId);
    if (!unit) return;

    setSaving(true);
    try {
      const response = await fetch(`/api/units/${unitId}/topics`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: newItemTitle,
          order_index: unit.topics.length,
        }),
      });

      if (!response.ok) throw new Error('Failed to create topic');

      setAddingTopicToUnit(null);
      setNewItemTitle('');
      onRefresh();
    } catch (error) {
      alert(error instanceof Error ? error.message : 'Failed to create topic');
    } finally {
      setSaving(false);
    }
  };

  const handleReorderUnit = async (unitId: string, direction: 'up' | 'down') => {
    const currentIndex = units.findIndex((u) => u.id === unitId);
    if (currentIndex === -1) return;

    const newIndex = direction === 'up' ? currentIndex - 1 : currentIndex + 1;
    if (newIndex < 0 || newIndex >= units.length) return;

    setSaving(true);
    try {
      const response = await fetch(`/api/units/${unitId}/reorder`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ newIndex }),
      });

      if (!response.ok) throw new Error('Failed to reorder unit');
      onRefresh();
    } catch (error) {
      alert(error instanceof Error ? error.message : 'Failed to reorder unit');
    } finally {
      setSaving(false);
    }
  };

  const handleReorderTopic = async (
    unitId: string,
    topicId: string,
    direction: 'up' | 'down'
  ) => {
    const unit = units.find((u) => u.id === unitId);
    if (!unit) return;

    const currentIndex = unit.topics.findIndex((t) => t.id === topicId);
    if (currentIndex === -1) return;

    const newIndex = direction === 'up' ? currentIndex - 1 : currentIndex + 1;
    if (newIndex < 0 || newIndex >= unit.topics.length) return;

    setSaving(true);
    try {
      const response = await fetch(`/api/topics/${topicId}/reorder`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ newIndex }),
      });

      if (!response.ok) throw new Error('Failed to reorder topic');
      onRefresh();
    } catch (error) {
      alert(error instanceof Error ? error.message : 'Failed to reorder topic');
    } finally {
      setSaving(false);
    }
  };

  if (units.length === 0) {
    return (
      <div className="text-center py-12 text-gray-500">
        <svg
          className="w-16 h-16 mx-auto mb-4 text-gray-300"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"
          />
        </svg>
        <p>No course structure yet</p>
        <p className="text-sm mt-2">Parse your syllabus to extract course structure</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {units.map((unit, unitIndex) => (
        <div
          key={unit.id}
          className="border-2 border-black rounded-lg p-4 shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]"
        >
          <div className="flex items-start justify-between mb-3">
            <div className="flex-1">
              {editingUnitId === unit.id ? (
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={editingTitle}
                    onChange={(e) => setEditingTitle(e.target.value)}
                    className="flex-1 px-2 py-1 border border-gray-300 rounded"
                    disabled={saving}
                  />
                  <button
                    onClick={() => handleSaveUnit(unit.id)}
                    disabled={saving}
                    className="px-3 py-1 bg-black text-white rounded text-sm hover:bg-gray-800 disabled:opacity-50"
                  >
                    Save
                  </button>
                  <button
                    onClick={() => setEditingUnitId(null)}
                    disabled={saving}
                    className="px-3 py-1 border border-gray-300 rounded text-sm hover:bg-gray-50"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <>
                  <h3 className="text-lg font-semibold">
                    {labels.unitLabel} {unit.orderIndex + 1}: {unit.title}
                  </h3>
                  {unit.description && (
                    <p className="text-sm text-gray-600 mt-1">{unit.description}</p>
                  )}
                </>
              )}
            </div>
            {editingUnitId !== unit.id && (
              <div className="flex gap-2">
                <button
                  onClick={() => handleReorderUnit(unit.id, 'up')}
                  disabled={unitIndex === 0 || saving}
                  className="text-gray-600 hover:text-gray-900 p-1 disabled:opacity-30 disabled:cursor-not-allowed"
                  title="Move up"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M5 15l7-7 7 7"
                    />
                  </svg>
                </button>
                <button
                  onClick={() => handleReorderUnit(unit.id, 'down')}
                  disabled={unitIndex === units.length - 1 || saving}
                  className="text-gray-600 hover:text-gray-900 p-1 disabled:opacity-30 disabled:cursor-not-allowed"
                  title="Move down"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M19 9l-7 7-7-7"
                    />
                  </svg>
                </button>
                <button
                  onClick={() => handleEditUnit(unit)}
                  className="text-gray-600 hover:text-gray-900 p-1"
                  title={`Edit ${labels.unitLabel.toLowerCase()}`}
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"
                    />
                  </svg>
                </button>
                <button
                  onClick={() => handleDeleteUnit(unit.id, unit.title)}
                  className="text-gray-600 hover:text-red-600 p-1"
                  title={`Delete ${labels.unitLabel.toLowerCase()}`}
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                    />
                  </svg>
                </button>
              </div>
            )}
          </div>

          <div className="ml-4 space-y-2">
            {unit.topics.map((topic, topicIndex) => (
              <div
                key={topic.id}
                className="flex items-center justify-between p-2 rounded hover:bg-gray-50"
              >
                {editingTopicId === topic.id ? (
                  <div className="flex items-center gap-2 flex-1">
                    <input
                      type="text"
                      value={editingTitle}
                      onChange={(e) => setEditingTitle(e.target.value)}
                      className="flex-1 px-2 py-1 border border-gray-300 rounded text-sm"
                      disabled={saving}
                    />
                    <button
                      onClick={() => handleSaveTopic(topic.id)}
                      disabled={saving}
                      className="px-2 py-1 bg-black text-white rounded text-xs hover:bg-gray-800 disabled:opacity-50"
                    >
                      Save
                    </button>
                    <button
                      onClick={() => setEditingTopicId(null)}
                      disabled={saving}
                      className="px-2 py-1 border border-gray-300 rounded text-xs hover:bg-gray-50"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <>
                    <a
                      href={`/dashboard/topics/${topic.id}`}
                      className="flex-1 cursor-pointer hover:text-blue-600"
                    >
                      <span className="text-sm font-medium">{topic.title}</span>
                      {topic.description && (
                        <p className="text-xs text-gray-600 mt-0.5">{topic.description}</p>
                      )}
                    </a>
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleReorderTopic(unit.id, topic.id, 'up')}
                        disabled={topicIndex === 0 || saving}
                        className="text-gray-600 hover:text-gray-900 p-1 disabled:opacity-30 disabled:cursor-not-allowed"
                        title="Move up"
                      >
                        <svg
                          className="w-3 h-3"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M5 15l7-7 7 7"
                          />
                        </svg>
                      </button>
                      <button
                        onClick={() => handleReorderTopic(unit.id, topic.id, 'down')}
                        disabled={topicIndex === unit.topics.length - 1 || saving}
                        className="text-gray-600 hover:text-gray-900 p-1 disabled:opacity-30 disabled:cursor-not-allowed"
                        title="Move down"
                      >
                        <svg
                          className="w-3 h-3"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M19 9l-7 7-7-7"
                          />
                        </svg>
                      </button>
                      <button
                        onClick={() => handleEditTopic(topic)}
                        className="text-gray-600 hover:text-gray-900 p-1"
                        title={`Edit ${labels.topicLabel.toLowerCase()}`}
                      >
                        <svg
                          className="w-3 h-3"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"
                          />
                        </svg>
                      </button>
                      <button
                        onClick={() => handleDeleteTopic(topic.id, topic.title)}
                        className="text-gray-600 hover:text-red-600 p-1"
                        title={`Delete ${labels.topicLabel.toLowerCase()}`}
                      >
                        <svg
                          className="w-3 h-3"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                          />
                        </svg>
                      </button>
                    </div>
                  </>
                )}
              </div>
            ))}

            {addingTopicToUnit === unit.id ? (
              <div className="flex items-center gap-2 p-2">
                <input
                  type="text"
                  value={newItemTitle}
                  onChange={(e) => setNewItemTitle(e.target.value)}
                  placeholder={`${labels.topicLabel} title...`}
                  className="flex-1 px-2 py-1 border border-gray-300 rounded text-sm"
                  disabled={saving}
                  autoFocus
                />
                <button
                  onClick={() => handleAddTopic(unit.id)}
                  disabled={saving || !newItemTitle.trim()}
                  className="px-2 py-1 bg-black text-white rounded text-xs hover:bg-gray-800 disabled:opacity-50"
                >
                  Add
                </button>
                <button
                  onClick={() => {
                    setAddingTopicToUnit(null);
                    setNewItemTitle('');
                  }}
                  disabled={saving}
                  className="px-2 py-1 border border-gray-300 rounded text-xs hover:bg-gray-50"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                onClick={() => setAddingTopicToUnit(unit.id)}
                className="ml-2 text-sm text-gray-600 hover:text-gray-900 flex items-center gap-1"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M12 4v16m8-8H4"
                  />
                </svg>
                Add {labels.topicLabel}
              </button>
            )}
          </div>
        </div>
      ))}

      {addingUnit ? (
        <div className="border-2 border-dashed border-gray-300 rounded-lg p-4">
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={newItemTitle}
              onChange={(e) => setNewItemTitle(e.target.value)}
              placeholder={`${labels.unitLabel} title...`}
              className="flex-1 px-3 py-2 border border-gray-300 rounded"
              disabled={saving}
              autoFocus
            />
            <button
              onClick={handleAddUnit}
              disabled={saving || !newItemTitle.trim()}
              className="px-4 py-2 bg-black text-white rounded text-sm font-medium hover:bg-gray-800 disabled:opacity-50"
            >
              Add {labels.unitLabel}
            </button>
            <button
              onClick={() => {
                setAddingUnit(false);
                setNewItemTitle('');
              }}
              disabled={saving}
              className="px-4 py-2 border border-gray-300 rounded text-sm hover:bg-gray-50"
            >
              Cancel
            </button>
          </div>
        </div>
      ) : (
        <button
          onClick={() => setAddingUnit(true)}
          className="w-full border-2 border-dashed border-gray-300 rounded-lg p-4 text-gray-600 hover:text-gray-900 hover:border-gray-400 transition-colors flex items-center justify-center gap-2"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M12 4v16m8-8H4"
            />
          </svg>
          Add {labels.unitLabel}
        </button>
      )}
    </div>
  );
}
