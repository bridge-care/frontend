import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiClient, ApiError } from '@/lib/apiClient';
import { BillingHistoryPage } from './BillingHistoryPage';

vi.mock('@/lib/apiClient', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/apiClient')>();
  return {
    ...actual,
    apiClient: {
      get: vi.fn(),
      getPaginated: vi.fn(),
    },
  };
});

describe('BillingHistoryPage Component', () => {
  let queryClient: QueryClient;

  beforeEach(() => {
    queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    vi.clearAllMocks();
  });

  it('handles error retry and displays cross-service payment records', async () => {
    vi.mocked(apiClient.getPaginated)
      .mockRejectedValueOnce(
        new ApiError({
          message: 'Tagihan gagal dimuat',
          statusCode: 500,
          requestId: 'req-pay-500',
        })
      )
      .mockResolvedValueOnce({
        data: [
          {
            id: 'p-1',
            order_id: 'ORDER-AMB-101',
            gross_amount: 125000,
            currency: 'IDR',
            transaction_status: 'pending',
            payment_token: 'snap-amb-101',
            redirect_url: 'https://sandbox.midtrans.com/amb-101',
            expiry_time: '2026-12-20T00:00:00Z',
            patient_id: 'pat-1',
            service_type: 'AMBULANCE',
            target_status: 'PENDING_PAYMENT',
            created_at: '2026-12-19T08:00:00Z',
          },
          {
            id: 'p-2',
            order_id: 'ORDER-CONS-202',
            gross_amount: 150000,
            currency: 'IDR',
            transaction_status: 'refund',
            expiry_time: '2026-12-20T00:00:00Z',
            patient_id: 'pat-1',
            service_type: 'CONSULTATION',
            target_status: 'REFUNDED',
            created_at: '2026-12-18T08:00:00Z',
          },
        ],
        meta: {
          page: 1,
          limit: 10,
          total_records: 2,
          total_pages: 1,
          timestamp: '',
          request_id: '',
        },
      });

    render(
      <QueryClientProvider client={queryClient}>
        <BillingHistoryPage />
      </QueryClientProvider>
    );

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('Tagihan gagal dimuat');
    });

    await userEvent.click(screen.getByRole('button', { name: /coba lagi/i }));

    await waitFor(() => {
      expect(screen.getByText('ORDER-AMB-101')).toBeInTheDocument();
      expect(screen.getByText('ORDER-CONS-202')).toBeInTheDocument();
      expect(within(screen.getByRole('table')).getByText('Ambulans')).toBeInTheDocument();
      expect(screen.getByText('Dana Dikembalikan')).toBeInTheDocument();
    });

    vi.mocked(apiClient.get).mockResolvedValueOnce({
      id: 'p-1',
      order_id: 'ORDER-AMB-101',
      gross_amount: 125000,
      currency: 'IDR',
      transaction_status: 'pending',
      expiry_time: '2026-12-20T00:00:00Z',
      patient_id: 'pat-1',
      service_type: 'AMBULANCE',
      target_status: 'PENDING_PAYMENT',
      created_at: '2026-12-19T08:00:00Z',
    });

    await userEvent.click(screen.getByRole('button', { name: /bayar sekarang/i }));

    await waitFor(() => {
      expect(screen.getByText('Pembayaran Transaksi Medis')).toBeInTheDocument();
    });
  });

  it('renders EmptyState when patient has no payment records', async () => {
    vi.mocked(apiClient.getPaginated).mockResolvedValueOnce({
      data: [],
      meta: {
        page: 1,
        limit: 10,
        total_records: 0,
        total_pages: 0,
        timestamp: '',
        request_id: '',
      },
    });

    render(
      <QueryClientProvider client={queryClient}>
        <BillingHistoryPage />
      </QueryClientProvider>
    );

    await waitFor(() => {
      expect(
        screen.getByText(/belum ada riwayat tagihan untuk kriteria yang dipilih/i)
      ).toBeInTheDocument();
    });
  });
});
