import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiClient, ApiError } from '@/lib/apiClient';
import { SlotBookingWizard } from './SlotBookingWizard';

vi.mock('@/lib/apiClient', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/apiClient')>();
  return {
    ...actual,
    apiClient: {
      get: vi.fn(),
      getPaginated: vi.fn(),
      post: vi.fn(),
    },
  };
});

describe('SlotBookingWizard Component', () => {
  let queryClient: QueryClient;

  beforeEach(() => {
    queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    vi.clearAllMocks();
  });

  it('loads dynamic slots, handles 409 conflict gracefully, and creates booking with Idempotency-Key', async () => {
    vi.mocked(apiClient.get).mockImplementation((url) => {
      if (url === '/api/v1/services') {
        return Promise.resolve([
          {
            id: 'svc-1',
            service_name: 'Infus & Vitamin Home Care',
            category: 'Nursing',
            description: 'Tindakan keperawatan di rumah',
            base_rate: 150000,
            is_active: true,
          },
        ]);
      }
      if (url.includes('/slots')) {
        return Promise.resolve({
          provider_id: 'prv-1',
          date: '2026-12-20',
          slots: [
            {
              start_time: '2026-12-20T01:00:00Z',
              end_time: '2026-12-20T02:00:00Z',
              is_available: true,
            },
            {
              start_time: '2026-12-20T02:00:00Z',
              end_time: '2026-12-20T03:00:00Z',
              is_available: true,
            },
            {
              start_time: '2026-12-20T03:00:00Z',
              end_time: '2026-12-20T04:00:00Z',
              is_available: false,
            },
          ],
        });
      }
      return Promise.resolve([]);
    });

    vi.mocked(apiClient.getPaginated).mockResolvedValue({
      data: [
        {
          provider_id: 'prv-1',
          role: 'NURSE',
          full_name: 'Ns. Ratna Sari',
          specialization: 'Nursing',
          str_number: 'STR-101',
          hourly_rate: 175000,
          rating: 4.9,
          total_reviews: 20,
          is_verified: true,
        },
      ],
      meta: {
        page: 1,
        limit: 9,
        total_records: 1,
        total_pages: 1,
        timestamp: '',
        request_id: '',
      },
    });

    vi.mocked(apiClient.post)
      .mockRejectedValueOnce(
        new ApiError({
          message: 'Slot terkunci pasien lain',
          statusCode: 409,
          code: 'SLOT_CONFLICT',
          requestId: 'req-slot-409',
        })
      )
      .mockRejectedValueOnce(new ApiError({ statusCode: 503, message: 'Unavailable' }))
      .mockResolvedValueOnce({
        booking_id: 'bkg-1',
        booking_code: 'HC-20261220-001',
        status: 'PENDING_PAYMENT',
        total_price: 350000,
        lock_expires_at: new Date(Date.now() + 900_000).toISOString(),
        payment_details: {
          order_id: 'ORDER-HC-1',
          snap_token: 'snap-hc-1',
          redirect_url: 'https://app.sandbox.midtrans.com/snap/v2/vtweb/snap-hc-1',
        },
      });

    const onBookingSuccess = vi.fn();

    render(
      <QueryClientProvider client={queryClient}>
        <SlotBookingWizard onBookingSuccess={onBookingSuccess} />
      </QueryClientProvider>
    );

    await waitFor(() => {
      expect(screen.getByText('Ns. Ratna Sari')).toBeInTheDocument();
    });

    await userEvent.click(screen.getByRole('button', { name: /pilih layanan/i }));
    await userEvent.click(screen.getByRole('button', { name: /pilih mitra/i }));

    await waitFor(() => {
      expect(screen.getAllByRole('radio').length).toBeGreaterThan(0);
    });

    const radios = screen.getAllByRole('radio');
    expect(radios[0]).not.toBeDisabled();
    expect(radios[1]).toBeDisabled();

    await userEvent.click(radios[0]);
    const addressInput = screen.getByLabelText(/alamat lengkap kunjungan/i);
    await userEvent.type(addressInput, 'Jl. Kemang Raya No. 12, Jakarta Selatan');

    const submitBtn = screen.getByRole('button', {
      name: /kunci slot & lanjut pembayaran/i,
    });
    await userEvent.click(submitBtn);

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(/terkunci atau dipesan/i);
      expect(screen.getByText(/ID Korelasi: req-slot/i)).toBeInTheDocument();
    });
    expect(addressInput).toHaveValue('Jl. Kemang Raya No. 12, Jakarta Selatan');

    await userEvent.click(submitBtn);
    expect(await screen.findByText(/Pesanan belum dibuat/i)).toBeInTheDocument();
    expect(onBookingSuccess).not.toHaveBeenCalled();
    await userEvent.click(submitBtn);

    await waitFor(() => {
      expect(apiClient.post).toHaveBeenCalledTimes(3);
      expect(vi.mocked(apiClient.post).mock.calls[2]?.[2]?.idempotencyKey).toBe(
        vi.mocked(apiClient.post).mock.calls[1]?.[2]?.idempotencyKey
      );
      expect(onBookingSuccess).toHaveBeenCalledTimes(1);
      expect(apiClient.post).toHaveBeenCalledWith(
        '/api/v1/bookings',
        expect.objectContaining({
          healthcare_provider_id: 'prv-1',
          start_time: '2026-12-20T01:00:00Z',
          end_time: '2026-12-20T03:00:00Z',
          service_address: 'Jl. Kemang Raya No. 12, Jakarta Selatan',
        }),
        expect.objectContaining({
          idempotencyKey: expect.any(String),
        })
      );
      expect(onBookingSuccess).toHaveBeenCalledWith(
        expect.objectContaining({ booking_id: 'bkg-1', total_price: 350000 })
      );
    });
  });
});
