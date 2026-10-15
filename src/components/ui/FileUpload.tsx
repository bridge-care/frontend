import React, { useState, useRef, type ChangeEvent, type DragEvent } from 'react';
import { UploadCloud, FileText, CheckCircle2, AlertCircle, Loader2, X } from 'lucide-react';
import { apiClient } from '@/lib/apiClient';

export interface UploadedFileResponse {
  id: string;
  filename: string;
  mime_type: string;
  size_bytes: number;
  url: string;
}

interface FileUploadProps {
  label?: string;
  accept?: string;
  maxSizeMB?: number;
  autoUpload?: boolean;
  onFileSelect?: (file: File) => void;
  onUploadSuccess?: (result: UploadedFileResponse) => void;
  disabled?: boolean;
}

export function FileUpload({
  label = 'Unggah Dokumen Medis (STR / SIP)',
  accept = '.pdf,.jpg,.jpeg,.png',
  maxSizeMB = 5,
  autoUpload = true,
  onFileSelect,
  onUploadSuccess,
  disabled = false,
}: FileUploadProps) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<UploadedFileResponse | null>(null);
  const [errorMessage, setErrorMessage] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const validateAndProcessFile = async (file: File) => {
    setErrorMessage('');
    const maxSizeBytes = maxSizeMB * 1024 * 1024;

    if (file.size > maxSizeBytes) {
      setErrorMessage(`Ukuran berkas melebihi batas maksimal ${maxSizeMB}MB.`);
      return;
    }

    const allowedTypes = ['application/pdf', 'image/jpeg', 'image/png', 'image/jpg'];
    if (!allowedTypes.includes(file.type) && !file.name.match(/\.(pdf|jpe?g|png)$/i)) {
      setErrorMessage('Format berkas tidak diizinkan. Gunakan format PDF, JPG, atau PNG.');
      return;
    }

    setSelectedFile(file);
    if (onFileSelect) {
      onFileSelect(file);
    }

    if (autoUpload) {
      await performUpload(file);
    }
  };

  const performUpload = async (file: File) => {
    setIsUploading(true);
    setErrorMessage('');

    try {
      const formData = new FormData();
      formData.append('file', file);

      const response = await apiClient<UploadedFileResponse>('/api/v1/uploads/documents', {
        method: 'POST',
        body: formData,
      });

      setUploadProgress(response);
      if (onUploadSuccess) {
        onUploadSuccess(response);
      }
    } catch (err: unknown) {
      const errObj = err as { message?: string };
      setErrorMessage(errObj?.message || 'Gagal mengunggah berkas ke server.');
    } finally {
      setIsUploading(false);
    }
  };

  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    if (!disabled && !isUploading) {
      setIsDragging(true);
    }
  };

  const handleDragLeave = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    if (disabled || isUploading) return;

    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      validateAndProcessFile(e.dataTransfer.files[0]);
    }
  };

  const handleInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      validateAndProcessFile(e.target.files[0]);
    }
  };

  const handleRemove = () => {
    setSelectedFile(null);
    setUploadProgress(null);
    setErrorMessage('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <div className="w-full">
      {label && <label className="mb-2 block text-sm font-semibold text-gray-700">{label}</label>}

      {!selectedFile ? (
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={() => !disabled && fileInputRef.current?.click()}
          className={`flex min-h-[160px] cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed p-6 text-center transition-colors ${
            isDragging
              ? 'border-blue-500 bg-blue-50/50'
              : 'border-gray-300 hover:border-gray-400 bg-gray-50/50'
          } ${disabled ? 'cursor-not-allowed opacity-60' : ''}`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept={accept}
            onChange={handleInputChange}
            disabled={disabled}
            className="hidden"
          />
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-blue-100 text-blue-600">
            <UploadCloud className="h-6 w-6" />
          </div>
          <p className="text-sm font-medium text-gray-800">
            Tarik berkas ke sini atau <span className="text-blue-600 underline">pilih dari perangkat</span>
          </p>
          <p className="mt-1 text-xs text-gray-500">Mendukung PDF, JPG, PNG (Maksimal {maxSizeMB}MB)</p>
        </div>
      ) : (
        <div className="flex items-center justify-between rounded-xl border border-gray-200 bg-white p-4 shadow-xs">
          <div className="flex items-center space-x-3 overflow-hidden">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-gray-100 text-gray-600">
              <FileText className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-gray-900">{selectedFile.name}</p>
              <p className="text-xs text-gray-500">
                {(selectedFile.size / (1024 * 1024)).toFixed(2)} MB
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-3">
            {isUploading && (
              <span className="flex items-center text-xs font-medium text-blue-600">
                <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> Mengunggah...
              </span>
            )}

            {uploadProgress && (
              <span className="flex items-center text-xs font-semibold text-emerald-600">
                <CheckCircle2 className="mr-1.5 h-4 w-4" /> Berhasil
              </span>
            )}

            {!isUploading && (
              <button
                type="button"
                onClick={handleRemove}
                className="rounded-lg p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
              >
                <X className="h-5 w-5" />
              </button>
            )}
          </div>
        </div>
      )}

      {errorMessage && (
        <div className="mt-2 flex items-center text-xs text-red-600">
          <AlertCircle className="mr-1.5 h-4 w-4 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}
    </div>
  );
}
