import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '@/lib/apiClient';
import { useAuthStore } from '@/stores/authStore';
import {
  loginUser,
  registerProvider,
  updateMyProfile,
  uploadMedicalDocument,
} from './api';
import { useProviderRegistration } from './useProviderRegistration';

vi.mock('./api', () => ({
  registerProvider: vi.fn(),
  loginUser: vi.fn(),
  uploadMedicalDocument: vi.fn(),
  updateMyProfile: vi.fn(),
}));

const basePayload = {
  email: 'nakes@bridgecare.id',
  password: 'Password123!',
  full_name: 'Ns. Uji',
  phone_number: '08123456',
  role: 'NURSE' as const,
  str_number: 'STR-1',
  sip_number: 'SIP-1',
  specialization: 'Umum',
  hourly_rate: 150000,
  bio: null,
};

describe('useProviderRegistration', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useAuthStore.getState().clearAuth();
  });

  it('menyelesaikan registrasi langsung tanpa unggah berkas', async () => {
    vi.mocked(registerProvider).mockResolvedValueOnce({
      user_id: 'u-1',
      provider_id: 'p-1',
      email: basePayload.email,
      full_name: basePayload.full_name,
      role: 'NURSE',
      created_at: '2026-12-01T10:00:00Z',
    });
    const onComplete = vi.fn();
    const { result } = renderHook(() => useProviderRegistration(onComplete));

    await act(async () => {
      await result.current.submitRegistration(basePayload, null, null);
    });
    expect(onComplete).toHaveBeenCalledWith(false);
    expect(loginUser).not.toHaveBeenCalled();
  });

  it('menangani gagal unggah dokumen tahap dua lalu berhasil saat retry', async () => {
    vi.mocked(registerProvider).mockResolvedValueOnce({
      user_id: 'u-2',
      provider_id: 'p-2',
      email: basePayload.email,
      full_name: basePayload.full_name,
      role: 'NURSE',
      created_at: '2026-12-01T10:00:00Z',
    });
    vi.mocked(loginUser).mockResolvedValueOnce({
      access_token: 'tok-2',
      token_type: 'Bearer',
      expires_in: 900,
      user: {
        id: 'u-2',
        email: basePayload.email,
        full_name: basePayload.full_name,
        role: 'NURSE',
        is_verified: false,
      },
    });
    vi.mocked(uploadMedicalDocument)
      .mockRejectedValueOnce(
        new ApiError({
          statusCode: 500,
          message: 'Gagal simpan berkas',
          requestId: 'r-1',
        })
      )
      .mockResolvedValueOnce({
        id: 'doc-str-1',
        url: '/uploads/str.pdf',
        filename: 'str.pdf',
        mime_type: 'application/pdf',
        size_bytes: 10,
      })
      .mockResolvedValueOnce({
        id: 'doc-sip-1',
        url: '/uploads/sip.pdf',
        filename: 'sip.pdf',
        mime_type: 'application/pdf',
        size_bytes: 10,
      });
    vi.mocked(updateMyProfile).mockResolvedValueOnce({
      id: 'u-2',
      email: basePayload.email,
      full_name: basePayload.full_name,
      phone_number: '08123456',
      role: 'NURSE',
      is_active: true,
      created_at: '',
      updated_at: '',
      profile: null,
      provider: null,
    });

    const onComplete = vi.fn();
    const { result } = renderHook(() => useProviderRegistration(onComplete));
    const strFile = new File(['a'], 'str.pdf', { type: 'application/pdf' });
    const sipFile = new File(['b'], 'sip.pdf', { type: 'application/pdf' });

    await act(async () => {
      await result.current.submitRegistration(basePayload, strFile, sipFile);
    });
    expect(result.current.partialSessionCreated).toBe(true);
    expect(result.current.errorMessage).toContain('Gagal simpan berkas');

    await act(async () => {
      await result.current.retryDocumentUpload();
    });
    expect(updateMyProfile).toHaveBeenCalledWith({
      str_document_url: '/uploads/str.pdf',
      sip_document_url: '/uploads/sip.pdf',
    });
    expect(onComplete).toHaveBeenCalledWith(true);
  });

  it('menangani galat registrasi tahap awal dan galat retry', async () => {
    vi.mocked(registerProvider).mockRejectedValueOnce(new Error('Network down'));
    const onComplete = vi.fn();
    const { result } = renderHook(() => useProviderRegistration(onComplete));

    await act(async () => {
      await result.current.submitRegistration(basePayload, null, null);
    });
    expect(result.current.errorMessage).toContain('Gagal memproses pendaftaran');

    await act(async () => {
      await result.current.retryDocumentUpload();
    });
    expect(onComplete).toHaveBeenCalledWith(true);
  });
});
