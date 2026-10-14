'use client';

import { useState } from 'react';

interface Document {
  id: string;
  filename: string;
  fileSize: number;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  errorMessage: string | null;
  createdAt: string;
}

interface DocumentListProps {
  courseId: string;
  initialDocuments: Document[];
  onDocumentProcessed?: () => void;
}

export function DocumentList({ courseId, initialDocuments, onDocumentProcessed }: DocumentListProps) {
  const [documents, setDocuments] = useState<Document[]>(initialDocuments);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [processing, setProcessing] = useState<string | null>(null);

  const handleProcess = async (documentId: string) => {
    setProcessing(documentId);

    try {
      const response = await fetch(`/api/documents/${documentId}/process`, {
        method: 'POST',
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error?.message || 'Failed to process document');
      }

      const result = await response.json();

      // Update document in list
      setDocuments(documents.map((doc) =>
        doc.id === documentId
          ? { ...doc, status: result.document.status, errorMessage: result.document.errorMessage || null }
          : doc
      ));

      // Notify parent if callback provided
      if (onDocumentProcessed) {
        onDocumentProcessed();
      }
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to process document');
    } finally {
      setProcessing(null);
    }
  };

  const handleDelete = async (documentId: string) => {
    if (!confirm('Are you sure you want to delete this document?')) {
      return;
    }

    setDeleting(documentId);

    try {
      const response = await fetch(`/api/documents/${documentId}`, {
        method: 'DELETE',
      });

      if (!response.ok) {
        throw new Error('Failed to delete document');
      }

      // Remove from list
      setDocuments(documents.filter((doc) => doc.id !== documentId));
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to delete document');
    } finally {
      setDeleting(null);
    }
  };

  const formatFileSize = (bytes: number): string => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const getStatusColor = (status: Document['status']): string => {
    switch (status) {
      case 'completed':
        return 'text-green-600 bg-green-50';
      case 'processing':
        return 'text-blue-600 bg-blue-50';
      case 'failed':
        return 'text-red-600 bg-red-50';
      default:
        return 'text-gray-600 bg-gray-50';
    }
  };

  if (documents.length === 0) {
    return null;
  }

  return (
    <div className="space-y-3">
      {documents.map((doc) => (
        <div
          key={doc.id}
          className="flex items-center justify-between p-4 border border-gray-200 rounded-md hover:border-gray-300 transition-colors"
        >
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-3">
              <svg
                className="w-8 h-8 text-gray-400 flex-shrink-0"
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
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-900 truncate">{doc.filename}</p>
                <div className="flex items-center gap-3 mt-1">
                  <span className="text-xs text-gray-500">{formatFileSize(doc.fileSize)}</span>
                  <span
                    className={`text-xs px-2 py-0.5 rounded-full ${getStatusColor(doc.status)}`}
                  >
                    {doc.status}
                  </span>
                  {doc.errorMessage && (
                    <span className="text-xs text-red-600" title={doc.errorMessage}>
                      Error: {doc.errorMessage}
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2 ml-4">
            {(doc.status === 'pending' || doc.status === 'failed') && (
              <button
                onClick={() => handleProcess(doc.id)}
                disabled={processing === doc.id}
                className="px-3 py-1.5 text-sm bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                title="Process document"
              >
                {processing === doc.id ? 'Processing...' : 'Process'}
              </button>
            )}
            <button
              onClick={() => handleDelete(doc.id)}
              disabled={deleting === doc.id || processing === doc.id}
              className="p-2 text-gray-400 hover:text-red-600 transition-colors disabled:opacity-50"
              title="Delete document"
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
        </div>
      ))}
    </div>
  );
}
