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

  const getStatusConfig = (status: Document['status']): { bg: string; text: string; label: string } => {
    switch (status) {
      case 'completed':
        return { bg: 'bg-mint/20 border-mint', text: 'text-black', label: 'Ready' };
      case 'processing':
        return { bg: 'bg-sky/20 border-sky', text: 'text-black', label: 'Processing' };
      case 'failed':
        return { bg: 'bg-coral/20 border-coral', text: 'text-black', label: 'Failed' };
      default:
        return { bg: 'bg-butter/20 border-butter', text: 'text-black', label: 'Pending' };
    }
  };

  if (documents.length === 0) {
    return null;
  }

  return (
    <div className="space-y-4">
      {documents.map((doc) => {
        const statusConfig = getStatusConfig(doc.status);
        
        return (
          <div
            key={doc.id}
            className="flex items-start gap-4 p-5 border-2 border-black/10 rounded-xl hover:border-black/20 transition-all hover:shadow-md bg-white"
          >
            {/* Icon */}
            <div className={`p-3 rounded-xl ${statusConfig.bg} border-2`}>
              <svg
                className="w-6 h-6 text-black/60"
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

            {/* Content */}
            <div className="flex-1 min-w-0">
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-black truncate mb-1">{doc.filename}</p>
                  <div className="flex items-center gap-3 flex-wrap">
                    <span className="text-sm text-black/60">{formatFileSize(doc.fileSize)}</span>
                    <span className={`text-xs px-3 py-1 rounded-full border-2 font-medium ${statusConfig.bg} ${statusConfig.text}`}>
                      {statusConfig.label}
                    </span>
                    {doc.status === 'processing' && (
                      <span className="text-xs text-black/50">This may take a minute...</span>
                    )}
                  </div>
                  {doc.errorMessage && (
                    <p className="text-sm text-coral font-medium mt-2 line-clamp-2" title={doc.errorMessage}>
                      {doc.errorMessage}
                    </p>
                  )}
                </div>

                {/* Actions */}
                <div className="flex items-center gap-2">
                  {(doc.status === 'pending' || doc.status === 'failed') && (
                    <button
                      onClick={() => handleProcess(doc.id)}
                      disabled={processing === doc.id}
                      className="px-4 py-2 text-sm bg-black text-white rounded-full hover:bg-black/80 transition-all hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed font-medium"
                      title="Process document"
                    >
                      {processing === doc.id ? (
                        <span className="flex items-center gap-2">
                          <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                          </svg>
                          Processing
                        </span>
                      ) : 'Process'}
                    </button>
                  )}
                  <button
                    onClick={() => handleDelete(doc.id)}
                    disabled={deleting === doc.id || processing === doc.id}
                    className="p-2 text-black/40 hover:text-coral hover:bg-coral/10 rounded-lg transition-colors disabled:opacity-50"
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
            </div>
          </div>
        );
      })}
    </div>
  );
}
