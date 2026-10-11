'use client';

import { useState, useCallback } from 'react';
import { DocumentUpload } from './document-upload';
import { DocumentList } from './document-list';

interface Document {
  id: string;
  filename: string;
  fileSize: number;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  errorMessage: string | null;
  createdAt: string;
}

interface DocumentsSectionProps {
  courseId: string;
  initialDocuments: Document[];
}

export function DocumentsSection({ courseId, initialDocuments }: DocumentsSectionProps) {
  const [documents, setDocuments] = useState<Document[]>(initialDocuments);
  const [refreshing, setRefreshing] = useState(false);

  const refreshDocuments = useCallback(async () => {
    setRefreshing(true);
    try {
      const response = await fetch(`/api/courses/${courseId}/documents`);
      if (response.ok) {
        const data = await response.json();
        setDocuments(data.documents);
      }
    } catch (err) {
      console.error('Failed to refresh documents:', err);
    } finally {
      setRefreshing(false);
    }
  }, [courseId]);

  return (
    <div className="bg-white rounded-lg border-2 border-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] p-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-xl font-semibold">Course Materials</h3>
        {documents.length > 0 && (
          <button
            onClick={refreshDocuments}
            disabled={refreshing}
            className="text-sm text-gray-600 hover:text-gray-900 transition-colors disabled:opacity-50"
            title="Refresh document list"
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
      </div>

      <DocumentUpload courseId={courseId} onUploadSuccess={refreshDocuments} />

      {documents.length > 0 ? (
        <div className="mt-6">
          <DocumentList courseId={courseId} initialDocuments={documents} />
        </div>
      ) : (
        <div className="mt-6 text-center py-8 text-gray-500">
          <svg
            className="w-12 h-12 mx-auto mb-3 text-gray-300"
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
          <p className="text-sm">No documents uploaded yet</p>
          <p className="text-xs mt-1">Upload your syllabus and course materials to get started</p>
        </div>
      )}
    </div>
  );
}
