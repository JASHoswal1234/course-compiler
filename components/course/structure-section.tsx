'use client';

import { useState, useCallback } from 'react';
import { CourseStructure } from './course-structure';
import { ParseSyllabusButton } from './parse-syllabus-button';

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

interface StructureSectionProps {
  courseId: string;
  initialUnits: Unit[];
  documentType?: string | null;
  hasCompletedDocuments: boolean;
}

export function StructureSection({
  courseId,
  initialUnits,
  documentType,
  hasCompletedDocuments,
}: StructureSectionProps) {
  const [units, setUnits] = useState<Unit[]>(initialUnits);
  const [currentDocumentType, setCurrentDocumentType] = useState<string | null | undefined>(documentType);
  const [refreshing, setRefreshing] = useState(false);

  const refreshStructure = useCallback(async () => {
    setRefreshing(true);
    try {
      const response = await fetch(`/api/courses/${courseId}/structure`);
      if (response.ok) {
        const data = await response.json();
        setUnits(data.units);
        setCurrentDocumentType(data.documentType);
      }
    } catch (err) {
      console.error('Failed to refresh structure:', err);
    } finally {
      setRefreshing(false);
    }
  }, [courseId]);

  return (
    <div className="bg-white rounded-lg border-2 border-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] p-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-xl font-semibold">Course Structure</h3>
        <div className="flex items-center gap-2">
          {units.length > 0 && (
            <button
              onClick={refreshStructure}
              disabled={refreshing}
              className="text-sm text-gray-600 hover:text-gray-900 transition-colors disabled:opacity-50"
              title="Refresh structure"
            >
              <svg
                className={`w-5 h-5 ${refreshing ? 'animate-spin' : ''}`}
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                />
              </svg>
            </button>
          )}
          <ParseSyllabusButton
            courseId={courseId}
            hasDocuments={hasCompletedDocuments}
            onSuccess={refreshStructure}
          />
        </div>
      </div>

      <CourseStructure 
        courseId={courseId} 
        initialUnits={units} 
        documentType={currentDocumentType}
        onRefresh={refreshStructure} 
      />
    </div>
  );
}
