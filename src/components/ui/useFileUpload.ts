import { useState, useCallback } from 'react';
import { apiClient, ApiError } from '@/lib/apiClient';

export interface UploadedFileResponse {
  id: string;
  filename: string;
  mime_type: string;
  size_bytes: number;
  url: string;
}

const ALLOWED_MIME_TYPES = ['application/pdf', 'image/jpeg', 'image/png', 'image/jpg'];
const ALLOWED_EXTENSION_PATTERN = /\.(pdf|jpe?g|png)$/i;

interface UseFileUploadOptions {
  maxSizeMB: number;
  autoUpload: boolean;
  onFileSelect?: (file: File) => void;
  onUploadSuccess?: (result: UploadedFileResponse) => void;
  onClear?: () => void;
}

export function useFileUpload({
  maxSizeMB,
  autoUpload,
  onFileSelect,
  onUploadSuccess,
  onClear,
}: UseFileUploadOptions) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadedFile, setUploadedFile] = useState<UploadedFileResponse | null>(null);
  const [errorMessage, setErrorMessage] = useState('');

  const performUpload = useCallback(
    async (file: File) => {
      setIsUploading(true);
      setErrorMessage('');

      try {
        const formData = new FormData();
        formData.append('file', file);
        const result = await apiClient.post<UploadedFileResponse>(
          '/api/v1/uploads/documents',
          formData
        );
        setUploadedFile(result);
        onUploadSuccess?.(result);
        return result;
      } catch (err) {
        const msg =
          err instanceof ApiError ? err.message : 'Gagal mengunggah berkas ke server.';
        setErrorMessage(msg);
        return null;
      } finally {
        setIsUploading(false);
      }
    },
    [onUploadSuccess]
  );

  const processFile = useCallback(
    async (file: File) => {
      setErrorMessage('');
      if (file.size > maxSizeMB * 1024 * 1024) {
        setErrorMessage(`Ukuran berkas melebihi batas maksimal ${maxSizeMB}MB.`);
        return;
      }
      if (
        !ALLOWED_MIME_TYPES.includes(file.type) &&
        !ALLOWED_EXTENSION_PATTERN.test(file.name)
      ) {
        setErrorMessage(
          'Format berkas tidak diizinkan. Gunakan format PDF, JPG, atau PNG.'
        );
        return;
      }

      setSelectedFile(file);
      setUploadedFile(null);
      onFileSelect?.(file);
      if (autoUpload) {
        await performUpload(file);
      }
    },
    [autoUpload, maxSizeMB, onFileSelect, performUpload]
  );

  const reset = useCallback(() => {
    setSelectedFile(null);
    setUploadedFile(null);
    setErrorMessage('');
    onClear?.();
  }, [onClear]);

  return {
    selectedFile,
    isUploading,
    uploadedFile,
    errorMessage,
    processFile,
    reset,
  };
}
