import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { DocumentUpload } from '@/components/course/document-upload';
import * as documentSchema from '@/lib/schemas/document';

// Mock fetch
global.fetch = vi.fn();

describe('DocumentUpload - Enhanced Features', () => {
  const mockOnUploadSuccess = vi.fn();
  const courseId = 'test-course-123';

  beforeEach(() => {
    vi.clearAllMocks();
    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValue({
      ok: true,
      json: async () => ({ document: { id: 'doc-1' } }),
    });
  });

  describe('Client-side validation', () => {
    it('should validate file type before upload', async () => {
      render(<DocumentUpload courseId={courseId} onUploadSuccess={mockOnUploadSuccess} />);

      const input = screen.getByLabelText(/upload pdf document/i) as HTMLInputElement;
      
      // Create invalid file (not PDF)
      const invalidFile = new File(['content'], 'document.txt', { type: 'text/plain' });
      
      Object.defineProperty(input, 'files', {
        value: [invalidFile],
        writable: false,
      });

      fireEvent.change(input);

      await waitFor(() => {
        const alert = screen.getByRole('alert');
        expect(alert).toBeInTheDocument();
        expect(alert).toHaveTextContent(/only pdf files are supported/i);
      });

      // Should not call API
      expect(global.fetch).not.toHaveBeenCalled();
    });

    it('should validate file size before upload', async () => {
      render(<DocumentUpload courseId={courseId} onUploadSuccess={mockOnUploadSuccess} />);

      const input = screen.getByLabelText(/upload pdf document/i) as HTMLInputElement;
      
      // Create oversized file (> 50MB)
      const largeFile = new File(
        [new ArrayBuffer(51 * 1024 * 1024)],
        'large.pdf',
        { type: 'application/pdf' }
      );
      
      Object.defineProperty(input, 'files', {
        value: [largeFile],
        writable: false,
      });

      fireEvent.change(input);

      await waitFor(() => {
        expect(screen.getByRole('alert')).toBeInTheDocument();
        expect(screen.getByText(/file size must be less than/i)).toBeInTheDocument();
      });

      // Should not call API
      expect(global.fetch).not.toHaveBeenCalled();
    });

    it('should allow valid PDF file', async () => {
      render(<DocumentUpload courseId={courseId} onUploadSuccess={mockOnUploadSuccess} />);

      const input = screen.getByLabelText(/upload pdf document/i) as HTMLInputElement;
      
      const validFile = new File(['content'], 'valid.pdf', { type: 'application/pdf' });
      
      Object.defineProperty(input, 'files', {
        value: [validFile],
        writable: false,
      });

      fireEvent.change(input);

      await waitFor(() => {
        expect(global.fetch).toHaveBeenCalledWith(
          `/api/courses/${courseId}/documents`,
          expect.objectContaining({ method: 'POST' })
        );
      });
    });
  });

  describe('Drag and drop functionality', () => {
    it('should show drag state on drag over', () => {
      render(<DocumentUpload courseId={courseId} onUploadSuccess={mockOnUploadSuccess} />);

      const dropZone = screen.getByText(/or drag and drop a pdf file/i).closest('div')?.parentElement;
      expect(dropZone).toBeInTheDocument();

      if (dropZone) {
        fireEvent.dragOver(dropZone);
        expect(screen.getByText(/drop your pdf here/i)).toBeInTheDocument();
      }
    });

    it('should clear drag state on drag leave', () => {
      render(<DocumentUpload courseId={courseId} onUploadSuccess={mockOnUploadSuccess} />);

      const dropZone = screen.getByText(/or drag and drop a pdf file/i).closest('div')?.parentElement;

      if (dropZone) {
        fireEvent.dragOver(dropZone);
        expect(screen.getByText(/drop your pdf here/i)).toBeInTheDocument();

        fireEvent.dragLeave(dropZone);
        expect(screen.queryByText(/drop your pdf here/i)).not.toBeInTheDocument();
      }
    });

    it('should handle file drop and upload', async () => {
      render(<DocumentUpload courseId={courseId} onUploadSuccess={mockOnUploadSuccess} />);

      const dropZone = screen.getByText(/or drag and drop a pdf file/i).closest('div')?.parentElement;
      expect(dropZone).toBeInTheDocument();

      if (dropZone) {
        const file = new File(['content'], 'dropped.pdf', { type: 'application/pdf' });
        const dataTransfer = {
          files: [file],
        };

        fireEvent.drop(dropZone, { dataTransfer });

        await waitFor(() => {
          expect(global.fetch).toHaveBeenCalledWith(
            `/api/courses/${courseId}/documents`,
            expect.objectContaining({ method: 'POST' })
          );
        });
      }
    });

    it('should validate dropped file', async () => {
      render(<DocumentUpload courseId={courseId} onUploadSuccess={mockOnUploadSuccess} />);

      const dropZone = screen.getByText(/or drag and drop a pdf file/i).closest('div')?.parentElement;

      if (dropZone) {
        const invalidFile = new File(['content'], 'invalid.txt', { type: 'text/plain' });
        const dataTransfer = {
          files: [invalidFile],
        };

        fireEvent.drop(dropZone, { dataTransfer });

        await waitFor(() => {
          const alert = screen.getByRole('alert');
          expect(alert).toBeInTheDocument();
          expect(alert).toHaveTextContent(/only pdf files are supported/i);
        });

        expect(global.fetch).not.toHaveBeenCalled();
      }
    });
  });

  describe('Upload progress', () => {
    it('should show progress bar during upload', async () => {
      render(<DocumentUpload courseId={courseId} onUploadSuccess={mockOnUploadSuccess} />);

      const input = screen.getByLabelText(/upload pdf document/i) as HTMLInputElement;
      const file = new File(['content'], 'test.pdf', { type: 'application/pdf' });
      
      Object.defineProperty(input, 'files', {
        value: [file],
        writable: false,
      });

      fireEvent.change(input);

      // Should show uploading state
      await waitFor(() => {
        expect(screen.getByText(/uploading\.\.\./i)).toBeInTheDocument();
      });

      // Should show progress bar
      await waitFor(() => {
        const progressBar = screen.getByRole('progressbar');
        expect(progressBar).toBeInTheDocument();
      });
    });

    it('should call onUploadSuccess after successful upload', async () => {
      render(<DocumentUpload courseId={courseId} onUploadSuccess={mockOnUploadSuccess} />);

      const input = screen.getByLabelText(/upload pdf document/i) as HTMLInputElement;
      const file = new File(['content'], 'test.pdf', { type: 'application/pdf' });
      
      Object.defineProperty(input, 'files', {
        value: [file],
        writable: false,
      });

      fireEvent.change(input);

      await waitFor(() => {
        expect(mockOnUploadSuccess).toHaveBeenCalled();
      }, { timeout: 2000 });
    });
  });

  describe('Accessibility', () => {
    it('should have proper ARIA labels', () => {
      render(<DocumentUpload courseId={courseId} onUploadSuccess={mockOnUploadSuccess} />);

      const input = screen.getByLabelText(/upload pdf document/i);
      expect(input).toBeInTheDocument();

      const button = screen.getByRole('button', { name: /choose pdf file to upload/i });
      expect(button).toBeInTheDocument();
    });

    it('should support keyboard navigation', () => {
      render(<DocumentUpload courseId={courseId} onUploadSuccess={mockOnUploadSuccess} />);

      const button = screen.getByRole('button', { name: /choose pdf file to upload/i });
      
      // Simulate Enter key
      fireEvent.keyDown(button, { key: 'Enter' });
      
      // Simulate Space key
      fireEvent.keyDown(button, { key: ' ' });
      
      // Both should work without errors
      expect(button).toBeInTheDocument();
    });

    it('should disable controls during upload', async () => {
      render(<DocumentUpload courseId={courseId} onUploadSuccess={mockOnUploadSuccess} />);

      const input = screen.getByLabelText(/upload pdf document/i) as HTMLInputElement;
      const button = screen.getByRole('button');
      const file = new File(['content'], 'test.pdf', { type: 'application/pdf' });
      
      Object.defineProperty(input, 'files', {
        value: [file],
        writable: false,
      });

      fireEvent.change(input);

      await waitFor(() => {
        expect(button).toBeDisabled();
      });
    });
  });

  describe('Error handling', () => {
    it('should display server error messages', async () => {
      (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
        ok: false,
        json: async () => ({
          error: {
            message: 'Upload failed due to server error',
          },
        }),
      });

      render(<DocumentUpload courseId={courseId} onUploadSuccess={mockOnUploadSuccess} />);

      const input = screen.getByLabelText(/upload pdf document/i) as HTMLInputElement;
      const file = new File(['content'], 'test.pdf', { type: 'application/pdf' });
      
      Object.defineProperty(input, 'files', {
        value: [file],
        writable: false,
      });

      fireEvent.change(input);

      await waitFor(() => {
        expect(screen.getByRole('alert')).toBeInTheDocument();
        expect(screen.getByText(/upload failed due to server error/i)).toBeInTheDocument();
      });
    });

    it('should show error icon in error message', async () => {
      render(<DocumentUpload courseId={courseId} onUploadSuccess={mockOnUploadSuccess} />);

      const input = screen.getByLabelText(/upload pdf document/i) as HTMLInputElement;
      const invalidFile = new File(['content'], 'invalid.txt', { type: 'text/plain' });
      
      Object.defineProperty(input, 'files', {
        value: [invalidFile],
        writable: false,
      });

      fireEvent.change(input);

      await waitFor(() => {
        const alert = screen.getByRole('alert');
        expect(alert).toBeInTheDocument();
        // Error should have visual indicator (icon)
        const svg = alert.querySelector('svg');
        expect(svg).toBeInTheDocument();
      });
    });
  });
});
