import { useState, useRef, type ChangeEvent, type DragEvent } from 'react';
import { UploadCloud } from 'lucide-react';
import { FileUploadError, FileUploadPreview } from './FileUploadPreview';
import { useFileUpload, type UploadedFileResponse } from './useFileUpload';

export type { UploadedFileResponse };

interface FileUploadProps {
  label?: string;
  accept?: string;
  maxSizeMB?: number;
  autoUpload?: boolean;
  onFileSelect?: (file: File) => void;
  onUploadSuccess?: (result: UploadedFileResponse) => void;
  onClear?: () => void;
  disabled?: boolean;
}

export function FileUpload({
  label = 'Unggah Dokumen Medis (STR / SIP)',
  accept = '.pdf,.jpg,.jpeg,.png',
  maxSizeMB = 5,
  autoUpload = true,
  onFileSelect,
  onUploadSuccess,
  onClear,
  disabled = false,
}: FileUploadProps) {
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { selectedFile, isUploading, uploadedFile, errorMessage, processFile, reset } =
    useFileUpload({ maxSizeMB, autoUpload, onFileSelect, onUploadSuccess, onClear });

  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    if (!disabled && !isUploading) setIsDragging(true);
  };

  const handleDragLeave = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    if (disabled || isUploading) return;
    if (e.dataTransfer.files?.length) {
      void processFile(e.dataTransfer.files[0]);
    }
  };

  const handleInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files?.length) {
      void processFile(e.target.files[0]);
    }
  };

  const handleRemove = () => {
    reset();
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const openFilePicker = () => {
    if (!disabled && !isUploading) fileInputRef.current?.click();
  };

  return (
    <div className="w-full">
      {label && (
        <label className="mb-2 block text-sm font-medium text-text-main">{label}</label>
      )}

      {!selectedFile ? (
        <div
          role="button"
          tabIndex={disabled ? -1 : 0}
          aria-label={label}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={openFilePicker}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              openFilePicker();
            }
          }}
          className={`flex min-h-[150px] cursor-pointer flex-col items-center justify-center rounded-card border-2 border-dashed p-6 text-center transition-colors ${
            isDragging
              ? 'border-primary-500 bg-primary-50'
              : 'border-surface-border-strong hover:border-primary-400 bg-surface-bg'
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
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-primary-100 text-primary-600">
            <UploadCloud className="h-6 w-6" />
          </div>
          <p className="text-sm font-medium text-text-main">
            Tarik berkas ke sini atau{' '}
            <span className="text-primary-600 underline">pilih dari perangkat</span>
          </p>
          <p className="mt-1 text-xs text-text-muted">
            Mendukung PDF, JPG, PNG (Maksimal {maxSizeMB}MB)
          </p>
        </div>
      ) : (
        <FileUploadPreview
          selectedFile={selectedFile}
          isUploading={isUploading}
          uploadedFile={uploadedFile}
          onRemove={handleRemove}
        />
      )}

      {errorMessage && <FileUploadError message={errorMessage} />}
    </div>
  );
}
