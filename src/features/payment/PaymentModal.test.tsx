import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { apiClient } from '@/lib/apiClient';
import { PaymentModal } from './PaymentModal';

vi.mock('@/lib/apiClient', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/apiClient')>();
  return {
    ...actual,
    apiClient: {
      get: vi.fn(),
    },
  };
});

describe('PaymentModal & PaymentStatusIndicator', () => {
  let queryClient: QueryClient;

  beforeEach(() => {
    queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    vi.clearAllMocks();
  });

  afterEach(() => {
    delete window.snap;
    vi.unstubAllGlobals();
  });

  it('invokes window.snap.pay when Snap is available and displays REQUIRES_REFUND polling state', async () => {
    const snapPayMock = vi.fn((_token, callbacks) => {
      callbacks?.onSuccess?.({});
    });
    window.snap = { pay: snapPayMock };

    vi.mocked(apiClient.get).mockResolvedValueOnce({
      id: 'pay-1',
      order_id: 'ORDER-HC-01',
      gross_amount: 350000,
      currency: 'IDR',
      transaction_status: 'settlement',
      expiry_time: '2026-12-20T00:00:00Z',
      patient_id: 'pat-1',
      service_type: 'BOOKING',
      target_status: 'REQUIRES_REFUND',
      created_at: '2026-12-19T00:00:00Z',
    });

    const onPaymentSettled = vi.fn();

    render(
      <QueryClientProvider client={queryClient}>
        <PaymentModal
          isOpen
          onClose={vi.fn()}
          onPaymentSettled={onPaymentSettled}
          payment={{
            order_id: 'ORDER-HC-01',
            reference_code: 'HC-001',
            total_amount: 350000,
            snap_token: 'snap-token-xyz',
            redirect_url: 'https://app.sandbox.midtrans.com/snap/v2/vtweb/snap-token-xyz',
          }}
        />
      </QueryClientProvider>
    );

    await waitFor(() => {
      expect(screen.getByText('Perlu Pengembalian Dana')).toBeInTheDocument();
      expect(screen.getByText(/menunggu proses refund manual/i)).toBeInTheDocument();
    });

    await userEvent.click(
      screen.getByRole('button', { name: /bayar via midtrans snap/i })
    );

    expect(snapPayMock).toHaveBeenCalledWith(
      'snap-token-xyz',
      expect.objectContaining({ onSuccess: expect.any(Function) })
    );
    expect(onPaymentSettled).toHaveBeenCalled();
  });

  it('opens redirect_url fallback and triggers DEV webhook simulator middleware', async () => {
    vi.mocked(apiClient.get).mockResolvedValueOnce({
      id: 'pay-2',
      order_id: 'ORDER-HC-02',
      gross_amount: 150000,
      currency: 'IDR',
      transaction_status: 'pending',
      expiry_time: '2026-12-20T00:00:00Z',
      patient_id: 'pat-1',
      service_type: 'CONSULTATION',
      target_status: 'PENDING_PAYMENT',
      created_at: '2026-12-19T00:00:00Z',
    });

    const openSpy = vi.fn();
    vi.stubGlobal('open', openSpy);
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ success: true }), { status: 200 })
      );
    vi.stubGlobal('fetch', fetchMock);

    render(
      <QueryClientProvider client={queryClient}>
        <PaymentModal
          isOpen
          onClose={vi.fn()}
          payment={{
            order_id: 'ORDER-HC-02',
            reference_code: 'CONS-001',
            total_amount: 150000,
            snap_token: '',
            redirect_url: 'https://app.sandbox.midtrans.com/snap/v2/vtweb/fallback',
          }}
        />
      </QueryClientProvider>
    );

    await userEvent.click(
      screen.getByRole('button', { name: /bayar via midtrans snap/i })
    );
    expect(openSpy).toHaveBeenCalledWith(
      'https://app.sandbox.midtrans.com/snap/v2/vtweb/fallback',
      '_blank',
      'noopener,noreferrer'
    );

    await userEvent.click(screen.getByRole('button', { name: /kirim webhook lunas/i }));
    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        '/__dev/midtrans-webhook',
        expect.objectContaining({ method: 'POST' })
      );
    });
  });
});
