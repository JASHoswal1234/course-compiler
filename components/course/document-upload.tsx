'use client';

import { useState, useRef } from 'react';
import { validateFile } from '@/lib/schemas/document';

interface DocumentUploadProps {
  courseId: string;
  onUploadSuccess: () => void;
}

export function DocumentUpload({ courseId, onUploadSuccess }: DocumentUploadProps) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const uploadFile = async (file: File) => {
    // Client-side validation
    const validation = validateFile(file);
    if (!validation.valid) {
      setError(validation.error || 'Invalid file');
      return;
    }

    setUploading(true);
    setError(null);
    setUploadProgress(0);

    try {
      const formData = new FormData();
      formData.append('file', file);

      // Simulate progress (real progress requires XHR or fetch with streams)
      const progressInterval = setInterval(() => {
        setUploadProgress((prev) => {
          if (prev === null) return 10;
          if (prev >= 90) return prev;
          return prev + 10;
        });
      }, 200);

      const response = await fetch(`/api/courses/${courseId}/documents`, {
        method: 'POST',
        body: formData,
      });

      clearInterval(progressInterval);
      setUploadProgress(100);

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error?.message || 'Upload failed');
      }

      // Reset input and notify parent
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
      
      // Small delay to show 100% before resetting
      setTimeout(() => {
        setUploadProgress(null);
        onUploadSuccess();
      }, 500);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed');
      setUploadProgress(null);
    } finally {
      setUploading(false);
    }
  };

  const handleFileSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    await uploadFile(file);
  };

  const handleDragOver = (event: React.DragEvent) => {
    event.preventDefault();
    event.stopPropagation();
    if (!uploading) {
      setIsDragging(true);
    }
  };

  const handleDragLeave = (event: React.DragEvent) => {
    event.preventDefault();
    event.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = async (event: React.DragEvent) => {
    event.preventDefault();
    event.stopPropagation();
    setIsDragging(false);

    if (uploading) return;

    const file = event.dataTransfer.files?.[0];
    if (!file) return;

    await uploadFile(file);
  };

  const handleButtonClick = () => {
    if (!uploading && fileInputRef.current) {
      fileInputRef.current.click();
    }
  };

  const handleKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      handleButtonClick();
    }
  };

  return (
    <div className="space-y-4">
      <input
        ref={fileInputRef}
        type="file"
        accept=".pdf"
        onChange={handleFileSelect}
        disabled={uploading}
        className="hidden"
        id="document-upload"
        aria-label="Upload PDF document"
      />
      
      {/* Drag and Drop Zone */}
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`relative border-2 border-dashed rounded-2xl p-8 transition-all ${
          isDragging
            ? 'border-black bg-black/5'
            : uploading
            ? 'border-black/20 bg-black/5'
            : 'border-black/20 hover:border-black/40'
        }`}
      >
        <div className="text-center">
          {/* Upload Icon */}
          <div className="w-16 h-16 bg-sky/20 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg 
              className={`w-8 h-8 text-sky transition-transform ${isDragging ? 'scale-110' : ''}`}
              fill="none" 
              stroke="currentColor" 
              viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
            </svg>
          </div>

          {/* Upload Button */}
          <button
            type="button"
            onClick={handleButtonClick}
            onKeyDown={handleKeyDown}
            disabled={uploading}
            className={`inline-flex items-center gap-2 px-6 py-3 bg-black text-white rounded-full transition-all font-medium mb-3 ${
              uploading ? 'opacity-50 cursor-not-allowed' : 'hover:bg-black/80 hover:scale-105'
            }`}
            aria-label={uploading ? 'Uploading document' : 'Choose PDF file to upload'}
          >
            {uploading ? (
              <>
                <svg className="animate-spin h-5 w-5" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
                Uploading...
              </>
            ) : (
              <>
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
                Choose File
              </>
            )}
          </button>

          {/* Drag and Drop Text */}
          <p className="text-sm text-black/70 mb-1">
            {isDragging ? (
              <span className="font-semibold">Drop your PDF here</span>
            ) : (
              <>or drag and drop a PDF file</>
            )}
          </p>

          {/* Upload Progress */}
          {uploadProgress !== null && (
            <div className="mt-4">
              <div className="w-full bg-black/10 rounded-full h-2 overflow-hidden">
                <div
                  className="bg-sky h-full transition-all duration-300 rounded-full"
                  style={{ width: `${uploadProgress}%` }}
                  role="progressbar"
                  aria-valuenow={uploadProgress}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label={`Upload progress: ${uploadProgress}%`}
                />
              </div>
              <p className="text-xs text-black/60 mt-2">{uploadProgress}% complete</p>
            </div>
          )}
        </div>
      </div>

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

      {/* Help Text */}
      <div className="flex items-start gap-2 text-xs text-black/50">
        <svg className="w-4 h-4 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
        <p>Only PDF files are supported. Maximum file size: 50MB</p>
      </div>
    </div>
  );
}
