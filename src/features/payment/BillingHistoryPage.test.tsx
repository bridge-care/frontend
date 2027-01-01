import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiClient, ApiError } from '@/lib/apiClient';
import { BillingHistoryPage } from './BillingHistoryPage';
import { paymentStatusKey } from './paymentStatus';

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
            expiry_time: new Date(Date.now() + 900_000).toISOString(),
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
            expiry_time: new Date(Date.now() + 900_000).toISOString(),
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
      expect(screen.getByText('Dana sudah dikembalikan')).toBeInTheDocument();
    });

    vi.mocked(apiClient.get).mockResolvedValueOnce({
      id: 'p-1',
      order_id: 'ORDER-AMB-101',
      gross_amount: 125000,
      currency: 'IDR',
      transaction_status: 'pending',
      expiry_time: new Date(Date.now() + 900_000).toISOString(),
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

  const receipt = {
    id: 'p-refund',
    order_id: 'ORDER-REFUND',
    gross_amount: 125000,
    currency: 'IDR',
    patient_id: 'patient',
    service_type: 'BOOKING',
    transaction_status: 'settlement',
    target_status: 'CONFIRMED',
    expiry_time: '',
    created_at: '2026-12-19T08:00:00Z',
  };
  const list = (...data: Array<typeof receipt>) => ({
    data,
    meta: {
      page: 1,
      limit: 10,
      total_records: data.length,
      total_pages: 1,
      timestamp: '',
      request_id: '',
    },
  });
  const mount = () =>
    render(
      <QueryClientProvider client={queryClient}>
        <BillingHistoryPage />
      </QueryClientProvider>
    );

  it('advances from confirmed through refund even if either server response is older', async () => {
    const detailKey = paymentStatusKey(null, receipt.order_id);
    const listKey = ['myPayments', null, '', '', 1];
    vi.mocked(apiClient.getPaginated).mockResolvedValue(list(receipt));
    queryClient.setQueryData(detailKey, receipt);
    mount();
    expect(await screen.findByText('Pesanan terkonfirmasi')).toBeVisible();
    act(() =>
      queryClient.setQueryData(
        listKey,
        list({ ...receipt, target_status: 'REQUIRES_REFUND' })
      )
    );
    expect(await screen.findByText('Perlu Pengembalian Dana')).toBeVisible();
    act(() =>
      queryClient.setQueryData(detailKey, {
        ...receipt,
        target_status: 'REFUNDED',
        transaction_status: 'refund',
      })
    );
    expect(await screen.findByText('Dana sudah dikembalikan')).toBeVisible();
    vi.mocked(apiClient.getPaginated).mockResolvedValue(
      list({ ...receipt, gross_amount: 250000 })
    );
    await act(async () => {
      queryClient.setQueryData(detailKey, receipt);
      await queryClient.invalidateQueries({ queryKey: listKey });
    });
    expect(await screen.findByText('Rp 250.000')).toBeVisible();
    expect(screen.getByText('Dana sudah dikembalikan')).toBeVisible();
    expect(screen.queryByText('Pesanan terkonfirmasi')).not.toBeInTheDocument();
  });

  it('rechecks an inconsistent payment but leaves ordinary pending orders alone', async () => {
    const pending = {
      ...receipt,
      order_id: 'ORDER-PENDING',
      transaction_status: 'pending',
      target_status: 'PENDING_PAYMENT',
    };
    vi.mocked(apiClient.getPaginated).mockResolvedValue(
      list({ ...receipt, transaction_status: 'pending' }, pending)
    );
    vi.mocked(apiClient.get).mockResolvedValue(receipt);
    mount();
    expect(await screen.findByText('Pesanan terkonfirmasi')).toBeVisible();
    expect(
      within(screen.getByRole('table')).getByText('Menunggu Pembayaran')
    ).toBeVisible();
    expect(apiClient.get).toHaveBeenCalledTimes(1);
    expect(apiClient.get).toHaveBeenCalledWith(
      '/api/v1/payments/ORDER-REFUND',
      expect.any(Object)
    );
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
