import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiClient, ApiError } from '@/lib/apiClient';
import { useAuthStore } from '@/stores/authStore';
import { RegisterPatientPage } from './RegisterPatientPage';
import { RegisterProviderPage } from './RegisterProviderPage';

vi.mock('@/lib/apiClient', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/apiClient')>();
  return {
    ...actual,
    apiClient: {
      post: vi.fn(),
      put: vi.fn(),
    },
  };
});

describe('Split Register Pages', () => {
  beforeEach(() => {
    useAuthStore.getState().clearAuth();
    vi.clearAllMocks();
  });

  it('submits patient registration and handles 409 without freezing form', async () => {
    vi.mocked(apiClient.post)
      .mockRejectedValueOnce(
        new ApiError({
          message: 'Email sudah terdaftar',
          statusCode: 409,
          code: 'CONFLICT',
          requestId: 'req-reg-409',
        })
      )
      .mockResolvedValueOnce({
        user_id: 'usr-pat-1',
        email: 'baru@bridgecare.id',
        full_name: 'Rina Pasien',
        role: 'PATIENT',
        created_at: '2026-12-19T00:00:00Z',
      });
    const onSuccess = vi.fn();

    render(<RegisterPatientPage onSuccess={onSuccess} />);

    await userEvent.type(screen.getByLabelText(/nama lengkap/i), 'Rina Pasien');
    await userEvent.type(screen.getByLabelText(/nomor telepon/i), '08123456789');
    await userEvent.type(screen.getByLabelText(/alamat email/i), 'baru@bridgecare.id');
    await userEvent.type(screen.getByLabelText(/kata sandi/i), 'Password123!');

    const submitBtn = screen.getByRole('button', { name: /daftar sebagai pasien/i });
    await userEvent.click(submitBtn);

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('Email sudah terdaftar');
      expect(screen.getByText(/ID Korelasi: req-reg-/i)).toBeInTheDocument();
    });
    expect(submitBtn).not.toBeDisabled();

    await userEvent.click(submitBtn);
    await waitFor(() => {
      expect(onSuccess).toHaveBeenCalledTimes(1);
    });
  });

  it('runs 2-stage provider registration with STR and SIP uploads', async () => {
    vi.mocked(apiClient.post).mockImplementation((url) => {
      if (url === '/api/v1/auth/register/provider') {
        return Promise.resolve({
          user_id: 'usr-prv-1',
          provider_id: 'prv-1',
          email: 'ratna@bridgecare.id',
          full_name: 'Ns. Ratna',
          role: 'NURSE',
          created_at: '2026-12-19T00:00:00Z',
        });
      }
      if (url === '/api/v1/auth/login') {
        return Promise.resolve({
          access_token: 'prv-token',
          token_type: 'Bearer',
          expires_in: 900,
          user: {
            id: 'usr-prv-1',
            provider_id: 'prv-1',
            email: 'ratna@bridgecare.id',
            full_name: 'Ns. Ratna',
            role: 'NURSE',
            is_verified: false,
          },
        });
      }
      if (url === '/api/v1/uploads/documents') {
        return Promise.resolve({
          id: 'doc-1',
          filename: 'doc.pdf',
          mime_type: 'application/pdf',
          size_bytes: 100,
          url: '/uploads/doc-1.pdf',
        });
      }
      return Promise.resolve(null);
    });
    vi.mocked(apiClient.put).mockResolvedValueOnce({ id: 'usr-prv-1' });
    const onSuccess = vi.fn();

    const { container } = render(<RegisterProviderPage onSuccess={onSuccess} />);

    await userEvent.type(screen.getByLabelText(/spesialisasi/i), 'Perawatan Luka');
    await userEvent.type(screen.getByLabelText(/nama lengkap/i), 'Ns. Ratna');
    await userEvent.type(screen.getByLabelText(/nomor telepon/i), '08198765432');
    await userEvent.type(screen.getByLabelText(/alamat email/i), 'ratna@bridgecare.id');
    await userEvent.type(screen.getByLabelText(/kata sandi/i), 'Nurse123!');
    await userEvent.type(screen.getByLabelText(/nomor str/i), 'STR-9901');
    await userEvent.type(screen.getByLabelText(/nomor sip/i), 'SIP-9902');

    const fileInputs = container.querySelectorAll('input[type="file"]');
    const strFile = new File(['str'], 'str.pdf', { type: 'application/pdf' });
    const sipFile = new File(['sip'], 'sip.pdf', { type: 'application/pdf' });
    await userEvent.upload(fileInputs[0] as HTMLInputElement, strFile);
    await userEvent.upload(fileInputs[1] as HTMLInputElement, sipFile);

    await userEvent.click(
      screen.getByRole('button', { name: /daftar sebagai tenaga medis/i })
    );

    await waitFor(() => {
      expect(apiClient.post).toHaveBeenCalledWith(
        '/api/v1/auth/register/provider',
        expect.objectContaining({
          role: 'NURSE',
          str_number: 'STR-9901',
          sip_number: 'SIP-9902',
        }),
        { skipAuthRefresh: true }
      );
      expect(apiClient.put).toHaveBeenCalledWith('/api/v1/auth/profile', {
        str_document_url: '/uploads/doc-1.pdf',
        sip_document_url: '/uploads/doc-1.pdf',
      });
      expect(useAuthStore.getState().accessToken).toBe('prv-token');
      expect(onSuccess).toHaveBeenCalledWith(true);
    });
  });
});
