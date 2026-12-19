import { AlertCircle, CheckCircle2, FileText, Loader2, X } from 'lucide-react';
import type { UploadedFileResponse } from './useFileUpload';

interface FileUploadPreviewProps {
  selectedFile: File;
  isUploading: boolean;
  uploadedFile: UploadedFileResponse | null;
  onRemove: () => void;
}

export function FileUploadPreview({
  selectedFile,
  isUploading,
  uploadedFile,
  onRemove,
}: FileUploadPreviewProps) {
  return (
    <div className="flex items-center justify-between rounded-container border border-surface-border bg-surface-card p-4 shadow-xs">
      <div className="flex items-center gap-3 overflow-hidden">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-control bg-surface-muted text-text-muted">
          <FileText className="h-5 w-5" />
        </div>
        <div className="min-w-0">
          <p className="truncate text-sm font-medium text-text-main">
            {selectedFile.name}
          </p>
          <p className="text-xs text-text-muted">
            {(selectedFile.size / (1024 * 1024)).toFixed(2)} MB
          </p>
        </div>
      </div>

      <div className="flex items-center gap-3">
        {isUploading && (
          <span className="flex items-center text-xs font-medium text-primary-600">
            <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> Mengunggah...
          </span>
        )}

        {uploadedFile && (
          <span className="flex items-center text-xs font-semibold text-success-600">
            <CheckCircle2 className="mr-1.5 h-4 w-4" /> Berhasil
          </span>
        )}

        {!isUploading && (
          <button
            type="button"
            aria-label="Hapus berkas"
            onClick={onRemove}
            className="rounded-control p-1.5 text-text-muted hover:bg-surface-muted hover:text-text-main"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>
    </div>
  );
}

export function FileUploadError({ message }: { message: string }) {
  return (
    <div className="mt-2 flex items-center text-xs text-danger-600" role="alert">
      <AlertCircle className="mr-1.5 h-4 w-4 shrink-0" />
      <span>{message}</span>
    </div>
  );
}
