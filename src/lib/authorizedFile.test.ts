import { renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useAuthStore } from '@/stores/authStore';
import {
  fetchAuthorizedFileBlob,
  openAuthorizedDocument,
  useAuthorizedFileUrl,
} from './authorizedFile';

const SAFE_URL = '/api/v1/uploads/11111111-1111-4111-8111-111111111111';

describe('authorizedFile', () => {
  const createObjectURL = vi.fn(() => 'blob:mock-object-url');
  const revokeObjectURL = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubGlobal('URL', {
      ...URL,
      createObjectURL,
      revokeObjectURL,
    });
    useAuthStore.getState().setSession(
      {
        id: 'usr-1',
        email: 'u@bridgecare.id',
        full_name: 'Pasien Uji',
        role: 'PATIENT',
        is_verified: true,
      },
      'tok-secret-123'
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    useAuthStore.getState().clearAuth();
  });

  it('menolak URL non-/api/v1/uploads/<uuid> tanpa memanggil fetch', async () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal('fetch', fetchSpy);

    await expect(fetchAuthorizedFileBlob('/uploads/str.pdf')).rejects.toThrow(
      'Jalur berkas tidak valid.'
    );
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('mengambil blob dengan header Bearer dan mencabut ObjectURL saat unmount', async () => {
    const mockBlob = new Blob(['img-bytes'], { type: 'image/png' });
    const fetchSpy = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      blob: async () => mockBlob,
    } as Response);
    vi.stubGlobal('fetch', fetchSpy);

    const { result, unmount } = renderHook(() => useAuthorizedFileUrl(SAFE_URL));

    await waitFor(() => {
      expect(result.current.objectUrl).toBe('blob:mock-object-url');
    });
    expect(result.current.mimeType).toBe('image/png');
    expect(fetchSpy).toHaveBeenCalledWith(
      expect.stringContaining('/v1/uploads/11111111-1111-4111-8111-111111111111'),
      expect.objectContaining({
        headers: { Authorization: 'Bearer tok-secret-123' },
      })
    );

    unmount();
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:mock-object-url');
  });

  it('mencoba refresh token sekali saat 401 dan menolak respons gagal lainnya', async () => {
    const mockBlob = new Blob(['ok'], { type: 'application/pdf' });
    const fetchSpy = vi
      .fn()
      .mockResolvedValueOnce({ ok: false, status: 401 } as Response)
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({ data: { access_token: 'tok-fresh-456' } }),
      } as Response)
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        blob: async () => mockBlob,
      } as Response);
    vi.stubGlobal('fetch', fetchSpy);

    const blob = await fetchAuthorizedFileBlob(SAFE_URL);
    expect(blob).toBe(mockBlob);
    expect(fetchSpy).toHaveBeenCalledTimes(3);

    fetchSpy.mockResolvedValueOnce({ ok: false, status: 403 } as Response);
    await expect(fetchAuthorizedFileBlob(SAFE_URL)).rejects.toThrow(
      'Berkas tidak dapat diakses.'
    );
  });

  it('menangani openAuthorizedDocument untuk tab baru dan fallback unduhan', async () => {
    const mockBlob = new Blob(['pdf'], { type: 'application/pdf' });
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        blob: async () => mockBlob,
      } as Response)
    );
    const openSpy = vi.spyOn(window, 'open').mockReturnValue({} as Window);
    await openAuthorizedDocument(SAFE_URL);
    expect(openSpy).toHaveBeenCalledWith(
      'blob:mock-object-url',
      '_blank',
      'noopener,noreferrer'
    );

    openSpy.mockReturnValue(null);
    await openAuthorizedDocument(SAFE_URL);
    openSpy.mockRestore();
  });

  it('menyetel pesan galat pada useAuthorizedFileUrl saat fetch ditolak', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 403 }));
    const { result } = renderHook(() => useAuthorizedFileUrl(SAFE_URL));
    await waitFor(() => {
      expect(result.current.error).toBe('Gagal memuat pratinjau berkas.');
    });
    expect(result.current.objectUrl).toBeNull();
  });
});
