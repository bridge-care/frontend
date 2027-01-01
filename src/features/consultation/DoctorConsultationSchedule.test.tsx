import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiClient, ApiError } from '@/lib/apiClient';
import { useAuthStore } from '@/stores/authStore';
import { DoctorConsultationSchedule } from './DoctorConsultationSchedule';

vi.mock('@/lib/apiClient', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/apiClient')>();
  return {
    ...actual,
    apiClient: {
      get: vi.fn(),
      getPaginated: vi.fn(),
      post: vi.fn(),
      put: vi.fn(),
    },
  };
});

describe('DoctorConsultationSchedule Component', () => {
  let queryClient: QueryClient;

  beforeEach(() => {
    queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    useAuthStore.getState().clearAuth();
    vi.clearAllMocks();
  });

  it('renders paginated doctors directory and initiates idempotent consultation', async () => {
    useAuthStore.getState().setSession(
      {
        id: 'pat-1',
        email: 'sarah@bridgecare.id',
        full_name: 'Sarah',
        role: 'PATIENT',
        is_verified: true,
      },
      'tok-pat'
    );

    vi.mocked(apiClient.get).mockResolvedValue([]);
    vi.mocked(apiClient.getPaginated).mockResolvedValueOnce({
      data: [
        {
          provider_id: 'doc-01',
          role: 'DOCTOR',
          full_name: 'dr. Handoko, Sp.PD',
          specialization: 'Dokter Spesialis Penyakit Dalam',
          str_number: 'STR-DOC-001',
          hourly_rate: 150000,
          rating: 4.9,
          total_reviews: 15,
          is_verified: true,
        },
      ],
      meta: {
        page: 1,
        limit: 20,
        total_records: 1,
        total_pages: 1,
        timestamp: '',
        request_id: '',
      },
    });

    vi.mocked(apiClient.post)
      .mockRejectedValueOnce(new ApiError({ statusCode: 503, message: 'Unavailable' }))
      .mockRejectedValueOnce(
        new ApiError({
          statusCode: 409,
          code: 'IDEMPOTENCY_CONFLICT',
          message: 'In flight',
        })
      )
      .mockResolvedValueOnce({
        consultation_id: 'c-new-01',
        consultation_code: 'CONS-NEW-01',
        status: 'PENDING_PAYMENT',
        payment_details: {
          order_id: 'ORDER-01',
          snap_token: 'snap-token-01',
          redirect_url: 'https://sandbox.midtrans.com/snap-token-01',
        },
        price: 150000,
      });

    const onInitiatePayment = vi.fn();

    render(
      <QueryClientProvider client={queryClient}>
        <DoctorConsultationSchedule
          onJoinRoom={vi.fn()}
          onInitiatePayment={onInitiatePayment}
        />
      </QueryClientProvider>
    );

    await waitFor(() => {
      expect(screen.getByText('dr. Handoko, Sp.PD')).toBeInTheDocument();
    });

    await userEvent.click(screen.getByRole('button', { name: /konsultasi/i }));
    expect(await screen.findByText(/Pesanan belum dibuat/i)).toBeInTheDocument();
    expect(onInitiatePayment).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole('button', { name: /konsultasi/i }));
    expect(
      await screen.findByText(/Permintaan sebelumnya masih diproses/i)
    ).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /konsultasi/i }));

    await waitFor(() => {
      expect(apiClient.post).toHaveBeenCalledTimes(3);
      const keys = vi
        .mocked(apiClient.post)
        .mock.calls.map((call) => call[2]?.idempotencyKey);
      expect(keys).toEqual([expect.any(String), keys[0], keys[0]]);
      expect(onInitiatePayment).toHaveBeenCalledTimes(1);
      expect(apiClient.post).toHaveBeenCalledWith(
        '/api/v1/consultations',
        { doctor_id: 'doc-01', scheduled_start: null },
        expect.objectContaining({ idempotencyKey: expect.any(String) })
      );
      expect(onInitiatePayment).toHaveBeenCalledWith({
        orderId: 'ORDER-01',
        snapToken: 'snap-token-01',
        redirectUrl: 'https://sandbox.midtrans.com/snap-token-01',
        amount: 150000,
        consultationId: 'c-new-01',
      });
    });
  });

  it('renders schedule manager for DOCTOR and saves weekly schedule quota', async () => {
    useAuthStore.getState().setSession(
      {
        id: 'usr-doc-1',
        provider_id: 'prv-doc-1',
        email: 'doc@bridgecare.id',
        full_name: 'dr. Handoko',
        role: 'DOCTOR',
        is_verified: true,
      },
      'tok-doc'
    );

    vi.mocked(apiClient.get).mockResolvedValue([]);
    vi.mocked(apiClient.getPaginated).mockResolvedValueOnce({
      data: [],
      meta: {
        page: 1,
        limit: 20,
        total_records: 0,
        total_pages: 0,
        timestamp: '',
        request_id: '',
      },
    });
    vi.mocked(apiClient.put).mockResolvedValueOnce([]);

    render(
      <QueryClientProvider client={queryClient}>
        <DoctorConsultationSchedule onJoinRoom={vi.fn()} onInitiatePayment={vi.fn()} />
      </QueryClientProvider>
    );

    await waitFor(() => {
      expect(screen.getByText(/pengaturan jadwal & kuota praktik/i)).toBeInTheDocument();
    });

    const saveBtn = await screen.findByRole('button', {
      name: /simpan jadwal praktik/i,
    });
    await userEvent.click(saveBtn);

    await waitFor(() => {
      expect(apiClient.put).toHaveBeenCalledWith(
        '/api/v1/doctors/me/schedules',
        expect.objectContaining({
          schedules: expect.arrayContaining([
            expect.objectContaining({ day_of_week: 1, max_quota: 5, is_active: true }),
          ]),
        })
      );
    });
  });
});
