'use client';

import { useState, useCallback, useEffect, useRef } from 'react';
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

const POLL_INTERVAL = 4000; // 4 seconds

export function DocumentsSection({ courseId, initialDocuments }: DocumentsSectionProps) {
  const [documents, setDocuments] = useState<Document[]>(initialDocuments);
  const [refreshing, setRefreshing] = useState(false);
  const pollingIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const isPollingRef = useRef(false);
  const abortControllerRef = useRef<AbortController | null>(null);

  // Check if any document needs polling
  const hasActiveDocuments = useCallback((docs: Document[]) => {
    return docs.some(doc => doc.status === 'pending' || doc.status === 'processing');
  }, []);

  // Fetch documents from API
  const fetchDocuments = useCallback(async (signal?: AbortSignal) => {
    try {
      const response = await fetch(`/api/courses/${courseId}/documents`, { signal });
      
      if (!response.ok) {
        throw new Error('Failed to fetch documents');
      }

      const data = await response.json();
      return data.documents as Document[];
    } catch (err) {
      // Don't log aborted requests
      if (err instanceof Error && err.name !== 'AbortError') {
        console.error('Failed to fetch documents:', err);
      }
      return null;
    }
  }, [courseId]);

  // Manual refresh
  const refreshDocuments = useCallback(async () => {
    setRefreshing(true);
    try {
      const docs = await fetchDocuments();
      if (docs) {
        setDocuments(docs);
      }
    } finally {
      setRefreshing(false);
    }
  }, [fetchDocuments]);

  // Start polling
  const startPolling = useCallback(() => {
    // Don't start if already polling
    if (isPollingRef.current) {
      return;
    }

    isPollingRef.current = true;

    const poll = async () => {
      // Cancel any in-flight request
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }

      // Create new abort controller for this request
      abortControllerRef.current = new AbortController();

      const docs = await fetchDocuments(abortControllerRef.current.signal);
      
      if (docs) {
        setDocuments(prevDocs => {
          // Only update if documents changed
          const hasChanged = JSON.stringify(prevDocs) !== JSON.stringify(docs);
          return hasChanged ? docs : prevDocs;
        });

        // Stop polling if no active documents
        if (!hasActiveDocuments(docs)) {
          stopPolling();
        }
      }
    };

    // Start polling interval
    pollingIntervalRef.current = setInterval(poll, POLL_INTERVAL);

    // Do initial poll
    poll();
  }, [fetchDocuments, hasActiveDocuments]);

  // Stop polling
  const stopPolling = useCallback(() => {
    if (pollingIntervalRef.current) {
      clearInterval(pollingIntervalRef.current);
      pollingIntervalRef.current = null;
    }

    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }

    isPollingRef.current = false;
  }, []);

  // Start/stop polling based on document status
  useEffect(() => {
    if (hasActiveDocuments(documents)) {
      startPolling();
    } else {
      stopPolling();
    }

    // Cleanup on unmount
    return () => {
      stopPolling();
    };
  }, [documents, hasActiveDocuments, startPolling, stopPolling]);

  // Pause polling when page is hidden (optional but recommended)
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.hidden) {
        stopPolling();
      } else if (hasActiveDocuments(documents)) {
        startPolling();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [documents, hasActiveDocuments, startPolling, stopPolling]);

  // Handle upload success - refresh and start polling
  const handleUploadSuccess = useCallback(async () => {
    const docs = await fetchDocuments();
    if (docs) {
      setDocuments(docs);
      // Polling will start automatically via useEffect
    }
  }, [fetchDocuments]);

  return (
    <div className="bg-white rounded-2xl border-2 border-black/10 shadow-lg p-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h3 className="text-2xl font-display font-bold mb-1">course materials.</h3>
          <p className="text-sm text-black/60">
            Upload PDFs and process them to extract content
          </p>
        </div>
        {documents.length > 0 && (
          <button
            onClick={refreshDocuments}
            disabled={refreshing}
            className="text-black/50 hover:text-black transition-colors disabled:opacity-50 p-2 rounded-lg hover:bg-black/5"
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

      <DocumentUpload courseId={courseId} onUploadSuccess={handleUploadSuccess} />

      {documents.length > 0 ? (
        <div className="mt-8">
          <DocumentList courseId={courseId} initialDocuments={documents} />
        </div>
      ) : (
        <div className="mt-8 text-center py-12 bg-butter/10 rounded-xl border-2 border-dashed border-butter/30">
          <div className="w-16 h-16 bg-butter/20 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg
              className="w-8 h-8 text-butter"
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
          <p className="font-medium text-black/80 mb-1">no documents yet.</p>
          <p className="text-sm text-black/60">
            Upload your syllabus and course materials to get started
          </p>
        </div>
      )}
    </div>
  );
}
