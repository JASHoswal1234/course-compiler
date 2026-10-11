'use client';

import { useState, useRef } from 'react';

interface DocumentUploadProps {
  courseId: string;
  onUploadSuccess: () => void;
}

export function DocumentUpload({ courseId, onUploadSuccess }: DocumentUploadProps) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setUploading(true);
    setError(null);

    try {
      const formData = new FormData();
      formData.append('file', file);

      const response = await fetch(`/api/courses/${courseId}/documents`, {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error?.message || 'Upload failed');
      }

      // Reset input and notify parent
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
      onUploadSuccess();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setUploading(false);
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
      />
      <label
        htmlFor="document-upload"
        className={`inline-block px-4 py-2 bg-black text-white rounded-md transition-colors cursor-pointer ${
          uploading ? 'opacity-50 cursor-not-allowed' : 'hover:bg-gray-800'
        }`}
      >
        {uploading ? 'Uploading...' : 'Upload Document'}
      </label>

      {error && (
        <div className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-md p-3">
          {error}
        </div>
      )}

      <p className="text-xs text-gray-500">
        Only PDF files are supported. Maximum file size: 50MB
      </p>
    </div>
  );
}
