import { useEffect, useState } from 'react';
import { useAuthStore } from '@/stores/authStore';
import { ApiError, refreshAccessTokenSingleFlight } from './apiClient';
import { normalizeEndpoint } from './apiHttpHelpers';
import { isSafeUploadPath } from './safeUrl';

const BASE_URL = import.meta.env.VITE_API_URL || '/api';

async function fetchAuthorizedResponse(
  safePath: string,
  signal?: AbortSignal
): Promise<Response> {
  const normalized = normalizeEndpoint(safePath);
  let token = useAuthStore.getState().accessToken;

  const send = (accessToken: string | null) =>
    fetch(`${BASE_URL}${normalized}`, {
      method: 'GET',
      credentials: 'include',
      signal,
      headers: accessToken ? { Authorization: `Bearer ${accessToken}` } : {},
    });

  let response = await send(token);
  if (response.status === 401) {
    token = await refreshAccessTokenSingleFlight();
    if (token) {
      response = await send(token);
    }
  }
  return response;
}

export async function fetchAuthorizedFileBlob(
  url: string,
  signal?: AbortSignal
): Promise<Blob> {
  if (!isSafeUploadPath(url)) {
    throw new ApiError({
      message: 'Jalur berkas tidak valid.',
      statusCode: 400,
      code: 'INVALID_FILE_PATH',
    });
  }

  const response = await fetchAuthorizedResponse(url.trim(), signal);
  if (!response.ok) {
    throw new ApiError({
      message: 'Berkas tidak dapat diakses.',
      statusCode: response.status,
      code: 'FILE_ACCESS_DENIED',
    });
  }
  return response.blob();
}

interface AuthorizedFileState {
  sourceUrl: string;
  objectUrl: string | null;
  mimeType: string | null;
  error: string | null;
}

export function useAuthorizedFileUrl(url?: string | null) {
  const safeUrl = isSafeUploadPath(url) ? (url as string).trim() : null;
  const [state, setState] = useState<AuthorizedFileState | null>(null);

  useEffect(() => {
    if (!safeUrl) {
      return;
    }

    const controller = new AbortController();
    let createdUrl: string | null = null;

    fetchAuthorizedFileBlob(safeUrl, controller.signal)
      .then((blob) => {
        if (controller.signal.aborted) return;
        createdUrl = URL.createObjectURL(blob);
        setState({
          sourceUrl: safeUrl,
          objectUrl: createdUrl,
          mimeType: blob.type || null,
          error: null,
        });
      })
      .catch(() => {
        if (controller.signal.aborted) return;
        setState({
          sourceUrl: safeUrl,
          objectUrl: null,
          mimeType: null,
          error: 'Gagal memuat pratinjau berkas.',
        });
      });

    return () => {
      controller.abort();
      if (createdUrl) {
        URL.revokeObjectURL(createdUrl);
      }
    };
  }, [safeUrl]);

  const isCurrent = Boolean(safeUrl && state?.sourceUrl === safeUrl);
  return {
    objectUrl: isCurrent ? (state?.objectUrl ?? null) : null,
    mimeType: isCurrent ? (state?.mimeType ?? null) : null,
    isLoading: Boolean(safeUrl && !isCurrent),
    error: isCurrent ? (state?.error ?? null) : null,
  };
}

export async function openAuthorizedDocument(url: string): Promise<void> {
  const blob = await fetchAuthorizedFileBlob(url);
  const objectUrl = URL.createObjectURL(blob);
  const opened = window.open(objectUrl, '_blank', 'noopener,noreferrer');
  if (!opened) {
    const anchor = document.createElement('a');
    anchor.href = objectUrl;
    anchor.download = url.split('/').pop() || 'dokumen';
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
  }
  setTimeout(() => {
    URL.revokeObjectURL(objectUrl);
  }, 60000);
}
