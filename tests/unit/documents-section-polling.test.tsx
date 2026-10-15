import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { DocumentsSection } from '@/components/course/documents-section';

// Mock child components
vi.mock('@/components/course/document-upload', () => ({
  DocumentUpload: ({ onUploadSuccess }: { onUploadSuccess: () => void }) => (
    <div data-testid="document-upload">
      <button onClick={onUploadSuccess}>Upload</button>
    </div>
  ),
}));

vi.mock('@/components/course/document-list', () => ({
  DocumentList: ({ initialDocuments }: any) => (
    <div data-testid="document-list">
      {initialDocuments.map((doc: any) => (
        <div key={doc.id} data-testid={`document-${doc.id}`}>
          {doc.filename} - {doc.status}
        </div>
      ))}
    </div>
  ),
}));

describe('DocumentsSection - Polling Functionality', () => {
  const mockCourseId = 'test-course-id';
  
  const mockPendingDoc = {
    id: 'doc-1',
    filename: 'test.pdf',
    fileSize: 1024,
    status: 'pending' as const,
    errorMessage: null,
    createdAt: '2024-01-01T00:00:00Z',
  };

  const mockProcessingDoc = {
    id: 'doc-2',
    filename: 'processing.pdf',
    fileSize: 2048,
    status: 'processing' as const,
    errorMessage: null,
    createdAt: '2024-01-01T00:00:00Z',
  };

  const mockCompletedDoc = {
    id: 'doc-3',
    filename: 'completed.pdf',
    fileSize: 3072,
    status: 'completed' as const,
    errorMessage: null,
    createdAt: '2024-01-01T00:00:00Z',
  };

  const mockFailedDoc = {
    id: 'doc-4',
    filename: 'failed.pdf',
    fileSize: 4096,
    status: 'failed' as const,
    errorMessage: 'Processing failed',
    createdAt: '2024-01-01T00:00:00Z',
  };

  beforeEach(() => {
    vi.useFakeTimers();
    global.fetch = vi.fn();
  });

  afterEach(() => {
    vi.clearAllTimers();
    vi.useRealTimers();
    vi.clearAllMocks();
  });

  describe('Polling initialization', () => {
    it('should start polling when document is pending', async () => {
      const mockFetch = vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ documents: [mockPendingDoc] }),
      });
      global.fetch = mockFetch;

      render(<DocumentsSection courseId={mockCourseId} initialDocuments={[mockPendingDoc]} />);

      // Component should render
      expect(screen.getByTestId('document-list')).toBeInTheDocument();

      // Flush microtasks for initial effect
      await vi.runOnlyPendingTimersAsync();

      // Verify initial poll was triggered
      expect(mockFetch).toHaveBeenCalledWith(
        `/api/courses/${mockCourseId}/documents`,
        expect.objectContaining({ signal: expect.any(AbortSignal) })
      );
    });

    it('should start polling when document is processing', async () => {
      const mockFetch = vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ documents: [mockProcessingDoc] }),
      });
      global.fetch = mockFetch;

      render(<DocumentsSection courseId={mockCourseId} initialDocuments={[mockProcessingDoc]} />);

      expect(screen.getByTestId('document-list')).toBeInTheDocument();

      await vi.runOnlyPendingTimersAsync();

      expect(mockFetch).toHaveBeenCalled();
    });

    it('should NOT start polling when all documents are completed', async () => {
      const mockFetch = vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ documents: [mockCompletedDoc] }),
      });
      global.fetch = mockFetch;

      render(<DocumentsSection courseId={mockCourseId} initialDocuments={[mockCompletedDoc]} />);

      expect(screen.getByTestId('document-list')).toBeInTheDocument();

      // Advance timer - should NOT trigger polling
      await vi.runOnlyPendingTimersAsync();

      // Fetch should not be called (no polling needed)
      expect(mockFetch).not.toHaveBeenCalled();
    });

    it('should NOT start polling when all documents are failed', async () => {
      const mockFetch = vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ documents: [mockFailedDoc] }),
      });
      global.fetch = mockFetch;

      render(<DocumentsSection courseId={mockCourseId} initialDocuments={[mockFailedDoc]} />);

      expect(screen.getByTestId('document-list')).toBeInTheDocument();

      await vi.runOnlyPendingTimersAsync();

      expect(mockFetch).not.toHaveBeenCalled();
    });
  });

  describe('Polling behavior', () => {
    it('should poll at 4-second intervals', async () => {
      const mockFetch = vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ documents: [mockProcessingDoc] }),
      });
      global.fetch = mockFetch;

      render(<DocumentsSection courseId={mockCourseId} initialDocuments={[mockProcessingDoc]} />);

      expect(screen.getByTestId('document-list')).toBeInTheDocument();

      // Wait for initial mount effects
      await vi.runOnlyPendingTimersAsync();
      const startCount = mockFetch.mock.calls.length;

      // Verify polling continues at intervals
      for (let i = 0; i < 3; i++) {
        vi.advanceTimersByTime(4000);
        await vi.runOnlyPendingTimersAsync();
      }

      // Should have made more calls than at start (at least 3 more)
      expect(mockFetch.mock.calls.length).toBeGreaterThanOrEqual(startCount + 3);
    });

    it('should stop polling when document status changes to completed', async () => {
      let callCount = 0;
      const mockFetch = vi.fn().mockImplementation(() => {
        callCount++;
        if (callCount <= 2) {
          return Promise.resolve({
            ok: true,
            json: async () => ({ documents: [mockProcessingDoc] }),
          });
        } else {
          return Promise.resolve({
            ok: true,
            json: async () => ({ documents: [mockCompletedDoc] }),
          });
        }
      });
      global.fetch = mockFetch;

      render(<DocumentsSection courseId={mockCourseId} initialDocuments={[mockProcessingDoc]} />);

      expect(screen.getByTestId('document-list')).toBeInTheDocument();

      // Initial poll(s) - document still processing
      await vi.runOnlyPendingTimersAsync();
      const beforeStopCount = mockFetch.mock.calls.length;

      // Poll that returns completed status - polling should stop
      vi.advanceTimersByTime(4000);
      await vi.runOnlyPendingTimersAsync();
      const afterStopCount = mockFetch.mock.calls.length;
      expect(afterStopCount).toBeGreaterThan(beforeStopCount);

      // Wait and verify no more polling
      vi.advanceTimersByTime(8000);
      await vi.runOnlyPendingTimersAsync();
      expect(mockFetch).toHaveBeenCalledTimes(afterStopCount); // No additional calls
    });

    it('should continue polling if one document completes but another is still processing', async () => {
      const mockFetch = vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ documents: [mockCompletedDoc, mockProcessingDoc] }),
      });
      global.fetch = mockFetch;

      render(
        <DocumentsSection 
          courseId={mockCourseId} 
          initialDocuments={[mockCompletedDoc, mockProcessingDoc]} 
        />
      );

      expect(screen.getByTestId('document-list')).toBeInTheDocument();

      // First poll
      await vi.runOnlyPendingTimersAsync();
      const firstCount = mockFetch.mock.calls.length;

      // Second poll - should still happen because one doc is processing
      vi.advanceTimersByTime(4000);
      await vi.runOnlyPendingTimersAsync();
      expect(mockFetch.mock.calls.length).toBeGreaterThan(firstCount);
    });
  });

  describe('Error handling', () => {
    it('should handle network errors gracefully', async () => {
      const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
      const mockFetch = vi.fn().mockRejectedValue(new Error('Network error'));
      global.fetch = mockFetch;

      render(<DocumentsSection courseId={mockCourseId} initialDocuments={[mockProcessingDoc]} />);

      expect(screen.getByTestId('document-list')).toBeInTheDocument();

      await vi.runOnlyPendingTimersAsync();

      expect(mockFetch).toHaveBeenCalled();
      // Component should still be rendered despite error
      expect(screen.getByTestId('document-list')).toBeInTheDocument();

      consoleError.mockRestore();
    });

    it('should handle failed API responses', async () => {
      const mockFetch = vi.fn().mockResolvedValue({
        ok: false,
        status: 500,
      });
      global.fetch = mockFetch;

      render(<DocumentsSection courseId={mockCourseId} initialDocuments={[mockProcessingDoc]} />);

      expect(screen.getByTestId('document-list')).toBeInTheDocument();

      await vi.runOnlyPendingTimersAsync();

      expect(mockFetch).toHaveBeenCalled();
      // Component should still be rendered
      expect(screen.getByTestId('document-list')).toBeInTheDocument();
    });

    it('should not log error for aborted requests', async () => {
      const consoleError = vi.spyOn(console, 'error');
      const abortError = new Error('Aborted');
      abortError.name = 'AbortError';
      
      const mockFetch = vi.fn().mockRejectedValue(abortError);
      global.fetch = mockFetch;

      render(<DocumentsSection courseId={mockCourseId} initialDocuments={[mockProcessingDoc]} />);

      expect(screen.getByTestId('document-list')).toBeInTheDocument();

      await vi.runOnlyPendingTimersAsync();

      expect(mockFetch).toHaveBeenCalled();
      // Should not log abort errors
      expect(consoleError).not.toHaveBeenCalled();

      consoleError.mockRestore();
    });
  });

  describe('Cleanup', () => {
    it('should cleanup polling on unmount', async () => {
      const mockFetch = vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ documents: [mockProcessingDoc] }),
      });
      global.fetch = mockFetch;

      const { unmount } = render(
        <DocumentsSection courseId={mockCourseId} initialDocuments={[mockProcessingDoc]} />
      );

      expect(screen.getByTestId('document-list')).toBeInTheDocument();

      // Start polling
      await vi.runOnlyPendingTimersAsync();
      const beforeUnmount = mockFetch.mock.calls.length;

      // Unmount component
      unmount();

      // Advance timer - should not trigger more polls
      vi.advanceTimersByTime(8000);
      await vi.runOnlyPendingTimersAsync();

      // Should be same count (no more after unmount)
      expect(mockFetch).toHaveBeenCalledTimes(beforeUnmount);
    });

    it('should cancel in-flight requests on unmount', async () => {
      let capturedSignal: AbortSignal | undefined = undefined;
      const mockFetch = vi.fn().mockImplementation(async (_url: string, options?: { signal?: AbortSignal }) => {
        if (options?.signal) {
          capturedSignal = options.signal;
        }
        // Return immediately for test
        return {
          ok: true,
          json: async () => ({ documents: [mockProcessingDoc] }),
        };
      });
      global.fetch = mockFetch;

      const { unmount } = render(
        <DocumentsSection courseId={mockCourseId} initialDocuments={[mockProcessingDoc]} />
      );

      expect(screen.getByTestId('document-list')).toBeInTheDocument();

      // Start polling (request in flight)
      await vi.runOnlyPendingTimersAsync();

      expect(mockFetch).toHaveBeenCalled();
      expect(capturedSignal).toBeDefined();

      // Unmount while polling is active
      unmount();

      // AbortSignal should be aborted
      expect(capturedSignal).toBeDefined();
      expect(capturedSignal!.aborted).toBe(true);
    });
  });

  describe('Visibility change handling', () => {
    it('should pause polling when page becomes hidden', async () => {
      const mockFetch = vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ documents: [mockProcessingDoc] }),
      });
      global.fetch = mockFetch;

      render(<DocumentsSection courseId={mockCourseId} initialDocuments={[mockProcessingDoc]} />);

      expect(screen.getByTestId('document-list')).toBeInTheDocument();

      // Poll once
      await vi.runOnlyPendingTimersAsync();
      const beforeHiddenCount = mockFetch.mock.calls.length;

      // Simulate page becoming hidden
      Object.defineProperty(document, 'hidden', {
        configurable: true,
        get: () => true,
      });
      
      document.dispatchEvent(new Event('visibilitychange'));
      await vi.runOnlyPendingTimersAsync();

      // Try to poll - should not happen
      vi.advanceTimersByTime(8000);
      await vi.runOnlyPendingTimersAsync();

      // Should be same count (paused)
      expect(mockFetch).toHaveBeenCalledTimes(beforeHiddenCount);
    });

    it('should resume polling when page becomes visible again', async () => {
      const mockFetch = vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ documents: [mockProcessingDoc] }),
      });
      global.fetch = mockFetch;

      render(<DocumentsSection courseId={mockCourseId} initialDocuments={[mockProcessingDoc]} />);

      expect(screen.getByTestId('document-list')).toBeInTheDocument();

      // First poll
      await vi.runOnlyPendingTimersAsync();
      const afterFirstPoll = mockFetch.mock.calls.length;

      // Simulate page becoming hidden
      Object.defineProperty(document, 'hidden', {
        configurable: true,
        get: () => true,
      });
      
      document.dispatchEvent(new Event('visibilitychange'));
      await vi.runOnlyPendingTimersAsync();

      // Simulate page becoming visible again
      Object.defineProperty(document, 'hidden', {
        configurable: true,
        get: () => false,
      });
      
      document.dispatchEvent(new Event('visibilitychange'));
      await vi.runOnlyPendingTimersAsync();

      // Poll should resume immediately
      expect(mockFetch.mock.calls.length).toBeGreaterThan(afterFirstPoll);
    });

    it('should NOT resume polling when page becomes visible if all documents are completed', async () => {
      const mockFetch = vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ documents: [mockCompletedDoc] }),
      });
      global.fetch = mockFetch;

      render(<DocumentsSection courseId={mockCourseId} initialDocuments={[mockCompletedDoc]} />);

      expect(screen.getByTestId('document-list')).toBeInTheDocument();

      // Simulate page becoming visible
      Object.defineProperty(document, 'hidden', {
        configurable: true,
        get: () => false,
      });
      
      document.dispatchEvent(new Event('visibilitychange'));
      await vi.runOnlyPendingTimersAsync();

      vi.advanceTimersByTime(4000);
      await vi.runOnlyPendingTimersAsync();

      // Should not poll (no active documents)
      expect(mockFetch).not.toHaveBeenCalled();
    });
  });

  describe('Upload success handling', () => {
    it('should refresh documents and start polling after upload', async () => {
      const mockFetch = vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ documents: [mockPendingDoc] }),
      });
      global.fetch = mockFetch;

      render(<DocumentsSection courseId={mockCourseId} initialDocuments={[]} />);

      expect(screen.queryByTestId('document-list')).not.toBeInTheDocument();

      // Simulate upload success
      const uploadButton = screen.getByText('Upload');
      uploadButton.click();

      // Flush the upload fetch call and any immediate effects
      await vi.runOnlyPendingTimersAsync();
      
      expect(mockFetch).toHaveBeenCalledWith(
        `/api/courses/${mockCourseId}/documents`,
        expect.anything()
      );

      const callsAfterUpload = mockFetch.mock.calls.length;

      // Now advance time and verify polling is happening
      vi.advanceTimersByTime(4000);
      await vi.runOnlyPendingTimersAsync();
      
      vi.advanceTimersByTime(4000);
      await vi.runOnlyPendingTimersAsync();
      
      // Should have polled multiple times after upload
      expect(mockFetch.mock.calls.length).toBeGreaterThan(callsAfterUpload);
    });
  });

  describe('Manual refresh', () => {
    it('should update documents when manual refresh is triggered', async () => {
      const mockFetch = vi.fn()
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({ documents: [mockProcessingDoc] }),
        })
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({ documents: [mockCompletedDoc] }),
        });
      global.fetch = mockFetch;

      render(<DocumentsSection courseId={mockCourseId} initialDocuments={[mockProcessingDoc]} />);

      expect(screen.getByTestId('document-list')).toBeInTheDocument();

      // Find and click refresh button
      const refreshButton = screen.getByTitle('Refresh document list');
      refreshButton.click();

      await vi.runOnlyPendingTimersAsync();

      expect(mockFetch).toHaveBeenCalledWith(
        `/api/courses/${mockCourseId}/documents`,
        expect.anything()
      );

      // Document list should be updated
      expect(screen.getByText(/completed/i)).toBeInTheDocument();
    });
  });
});
