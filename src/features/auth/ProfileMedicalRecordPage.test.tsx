import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiClient, ApiError } from '@/lib/apiClient';
import { useAuthStore } from '@/stores/authStore';
import { ProfileMedicalRecordPage } from './ProfileMedicalRecordPage';

vi.mock('@/lib/apiClient', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/apiClient')>();
  return {
    ...actual,
    apiClient: {
      get: vi.fn(),
      put: vi.fn(),
      post: vi.fn(),
    },
  };
});

describe('ProfileMedicalRecordPage Component', () => {
  let queryClient: QueryClient;

  beforeEach(() => {
    queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    useAuthStore.getState().clearAuth();
    vi.clearAllMocks();
  });

  it('shows loading state, error retry, and updates patient profile', async () => {
    useAuthStore.getState().setSession(
      {
        id: 'pat-1',
        email: 'pat@bridgecare.id',
        full_name: 'Pasien Lama',
        role: 'PATIENT',
        is_verified: true,
      },
      'tok-pat'
    );

    vi.mocked(apiClient.get)
      .mockRejectedValueOnce(
        new ApiError({
          message: 'Server sibuk',
          statusCode: 503,
          requestId: 'req-me-503',
        })
      )
      .mockResolvedValueOnce({
        id: 'pat-1',
        email: 'pat@bridgecare.id',
        full_name: 'Pasien Lama',
        phone_number: '081111111',
        role: 'PATIENT',
        is_active: true,
        created_at: '2026-12-01T00:00:00Z',
        updated_at: '2026-12-01T00:00:00Z',
        profile: {
          blood_type: 'O',
          allergies: 'Debu',
        },
        provider: null,
      });

    vi.mocked(apiClient.put).mockResolvedValueOnce({
      id: 'pat-1',
      email: 'pat@bridgecare.id',
      full_name: 'Pasien Baru',
      phone_number: '081111111',
      role: 'PATIENT',
      is_active: true,
      created_at: '2026-12-01T00:00:00Z',
      updated_at: '2026-12-19T00:00:00Z',
      profile: {
        blood_type: 'O',
        allergies: 'Debu',
      },
      provider: null,
    });

    render(
      <QueryClientProvider client={queryClient}>
        <ProfileMedicalRecordPage />
      </QueryClientProvider>
    );

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('Server sibuk');
    });

    await userEvent.click(screen.getByRole('button', { name: /coba lagi/i }));

    await waitFor(() => {
      expect(screen.getByLabelText(/nama lengkap/i)).toHaveValue('Pasien Lama');
    });

    const nameInput = screen.getByLabelText(/nama lengkap/i);
    await userEvent.clear(nameInput);
    await userEvent.type(nameInput, 'Pasien Baru');
    await userEvent.selectOptions(screen.getByLabelText(/jenis kelamin/i), 'MALE');
    await userEvent.type(screen.getByLabelText(/golongan darah/i), '+');
    await userEvent.type(screen.getByLabelText(/alamat lengkap/i), 'Jl. Sudirman');
    await userEvent.type(screen.getByLabelText(/riwayat alergi/i), ' Dingin');
    await userEvent.type(screen.getByLabelText(/riwayat penyakit kronis/i), 'Tidak ada');
    await userEvent.type(screen.getByLabelText(/catatan medis tambahan/i), 'Stabil');
    await userEvent.type(screen.getByLabelText(/nama kontak darurat/i), 'Rina');
    await userEvent.type(screen.getByLabelText(/telepon kontak darurat/i), '08129999');
    await userEvent.click(
      screen.getByRole('button', { name: /simpan perubahan profil/i })
    );

    await waitFor(() => {
      expect(apiClient.put).toHaveBeenCalledWith(
        '/api/v1/auth/profile',
        expect.objectContaining({ full_name: 'Pasien Baru' })
      );
      expect(useAuthStore.getState().user?.full_name).toBe('Pasien Baru');
    });
  });

  it('renders provider credential status and STR/SIP upload section', async () => {
    vi.mocked(apiClient.get).mockResolvedValueOnce({
      id: 'doc-1',
      email: 'dok@bridgecare.id',
      full_name: 'dr. Handoko',
      phone_number: '08120000',
      role: 'DOCTOR',
      is_active: true,
      created_at: '2026-12-01T00:00:00Z',
      updated_at: '2026-12-01T00:00:00Z',
      profile: null,
      provider: {
        id: 'prv-doc-1',
        str_number: 'STR-DOC-01',
        sip_number: 'SIP-DOC-01',
        str_document_url: '/api/v1/uploads/77777777-7777-4777-8777-777777777777',
        sip_document_url: null,
        specialization: 'Umum',
        hourly_rate: 150000,
        bio: 'Dokter keluarga',
        rating: 4.9,
        total_reviews: 20,
        is_verified: false,
        verification_status: 'PENDING',
      },
    });

    render(
      <QueryClientProvider client={queryClient}>
        <ProfileMedicalRecordPage />
      </QueryClientProvider>
    );

    await waitFor(() => {
      expect(screen.getByText('STR-DOC-01')).toBeInTheDocument();
      expect(screen.getByText('Menunggu')).toBeInTheDocument();
      expect(screen.getByText(/lihat berkas str/i)).toBeInTheDocument();
    });
  });
});
