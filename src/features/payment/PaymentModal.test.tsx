import { focusManager, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { apiClient, ApiError } from '@/lib/apiClient';
import { writePaymentMarker } from '@/lib/paymentSession';
import { queryClient as productionQueryClient } from '@/lib/queryClient';
import { useAuthStore } from '@/stores/authStore';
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
    focusManager.setFocused(undefined);
    useAuthStore.getState().clearAuth();
    sessionStorage.clear();
    vi.useRealTimers();
  });

  it('invokes window.snap.pay when Snap is available and displays REQUIRES_REFUND polling state', async () => {
    const snapPayMock = vi.fn((_token, callbacks) => {
      callbacks?.onSuccess?.({});
    });
    window.snap = { pay: snapPayMock };

    vi.mocked(apiClient.get).mockResolvedValue({
      transaction_status: 'pending',
      target_status: 'PENDING_PAYMENT',
    });
    const refund = {
      id: 'pay-1',
      order_id: 'ORDER-HC-01',
      gross_amount: 350000,
      currency: 'IDR',
      transaction_status: 'settlement',
      expiry_time: new Date(Date.now() + 900_000).toISOString(),
      patient_id: 'pat-1',
      service_type: 'BOOKING',
      target_status: 'REQUIRES_REFUND',
      created_at: '2026-12-19T00:00:00Z',
    };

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
            initial_status: 'PENDING_PAYMENT',
            transaction_status: 'pending',
            total_amount: 350000,
            snap_token: 'snap-token-xyz',
            redirect_url: 'https://app.sandbox.midtrans.com/snap/v2/vtweb/snap-token-xyz',
          }}
        />
      </QueryClientProvider>
    );

    await userEvent.click(
      await screen.findByRole('button', { name: /bayar via midtrans snap/i })
    );

    expect(snapPayMock).toHaveBeenCalledWith(
      'snap-token-xyz',
      expect.objectContaining({ onSuccess: expect.any(Function) })
    );
    expect(
      screen.getByText('Pembayaran diterima. Pesanan sedang dikonfirmasi.')
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: /bayar via midtrans snap/i })
    ).not.toBeInTheDocument();
    expect(onPaymentSettled).not.toHaveBeenCalled();

    vi.mocked(apiClient.get).mockResolvedValue(refund);
    await queryClient.invalidateQueries({ queryKey: ['paymentStatus'] });
    expect(await screen.findByText(/dana akan dikembalikan/i)).toBeInTheDocument();
  });

  it('slows polling, warns after two minutes and stops on a final server response', async () => {
    vi.useFakeTimers();
    const get = vi.mocked(apiClient.get);
    get.mockResolvedValue({
      transaction_status: 'capture',
      target_status: 'PENDING_PAYMENT',
    });
    const { unmount } = render(
      <QueryClientProvider client={queryClient}>
        <PaymentModal
          isOpen
          onClose={vi.fn()}
          payment={{
            order_id: 'ORDER-POLL',
            reference_code: 'HC-POLL',
            total_amount: 100000,
            snap_token: '',
            redirect_url: '',
            service_type: 'BOOKING',
          }}
        />
      </QueryClientProvider>
    );
    const advance = (ms: number) =>
      act(() => vi.advanceTimersByTimeAsync(ms).then(() => undefined));
    await advance(3_000);
    expect(get.mock.calls.length).toBeGreaterThanOrEqual(2);
    await advance(63_000);
    const slowCalls = get.mock.calls.length;
    await advance(3_000);
    expect(get).toHaveBeenCalledTimes(slowCalls);
    await advance(60_000);
    expect(screen.getByRole('status')).toHaveTextContent(/tidak perlu membayar lagi/);
    get.mockResolvedValue({
      order_id: 'ORDER-POLL',
      transaction_status: 'settlement',
      target_status: 'CONFIRMED',
      service_type: 'BOOKING',
    });
    await advance(11_000);
    expect(screen.getByRole('status')).toHaveTextContent('Pesanan terkonfirmasi');
    const calls = get.mock.calls.length;
    await advance(30_000);
    expect(get).toHaveBeenCalledTimes(calls);
    unmount();
    await advance(30_000);
    expect(get).toHaveBeenCalledTimes(calls);
  });

  const mountPending = (
    expiry?: string,
    initialStatus: string | null = 'PENDING_PAYMENT'
  ) =>
    render(
      <QueryClientProvider client={queryClient}>
        <PaymentModal
          isOpen
          onClose={vi.fn()}
          payment={{
            order_id: 'ORDER-CHECK',
            reference_code: 'HC-CHECK',
            total_amount: 100000,
            snap_token: 'token',
            redirect_url: '',
            expiry_time: expiry,
            initial_status: initialStatus ?? undefined,
            transaction_status: 'pending',
          }}
        />
      </QueryClientProvider>
    );
  const advance = (ms: number) =>
    act(() => vi.advanceTimersByTimeAsync(ms).then(() => undefined));

  it.each([
    ['CONFIRMED', 'PENDING_PAYMENT', false],
    ['PENDING_PAYMENT', 'CONFIRMED', false],
    [null, 'PENDING_PAYMENT', true],
  ] as const)(
    'checks the order stage in both sources: %s, %s',
    async (seedStatus, detailStatus, canPay) => {
      vi.useFakeTimers();
      const detail = { transaction_status: 'pending', target_status: detailStatus };
      vi.mocked(apiClient.get).mockResolvedValue(detail);
      queryClient.setQueryData(['paymentStatus', null, 'ORDER-CHECK'], detail);
      mountPending(undefined, seedStatus);
      await advance(3_100);
      expect(apiClient.get).toHaveBeenCalledTimes(2);
      expect(screen.getByRole('status')).toHaveTextContent(
        canPay ? 'Menunggu Pembayaran' : 'Status pembayaran sedang diperiksa.'
      );
      expect(
        Boolean(screen.queryByRole('button', { name: /bayar via midtrans snap/i }))
      ).toBe(canPay);
    }
  );

  it.each(['pending', 'settlement'])(
    'stops GET after unmount while %s',
    async (transaction_status) => {
      vi.useFakeTimers();
      vi.mocked(apiClient.get).mockResolvedValue({
        transaction_status,
        target_status: 'PENDING_PAYMENT',
      });
      const view = mountPending();
      await advance(3_100);
      expect(apiClient.get).toHaveBeenCalledTimes(2);
      view.unmount();
      await advance(120_000);
      expect(apiClient.get).toHaveBeenCalledTimes(2);
    }
  );

  it('makes only one server check for an expired invoice and never offers payment', async () => {
    vi.useFakeTimers();
    const expiry = new Date(Date.now() - 1_000).toISOString();
    vi.mocked(apiClient.get).mockResolvedValue({
      transaction_status: 'pending',
      target_status: 'PENDING_PAYMENT',
      expiry_time: expiry,
    });
    mountPending(expiry);
    await advance(120_000);
    expect(apiClient.get).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('status')).toHaveTextContent(
      'Batas waktu pembayaran telah lewat.'
    );
    expect(
      screen.queryByRole('button', { name: /bayar via midtrans snap/i })
    ).not.toBeInTheDocument();
  });

  it('checks the server once when an open invoice reaches its deadline', async () => {
    vi.useFakeTimers();
    const expiry = new Date(Date.now() + 1_000).toISOString();
    vi.mocked(apiClient.get).mockResolvedValue({
      transaction_status: 'pending',
      target_status: 'PENDING_PAYMENT',
      expiry_time: expiry,
    });
    mountPending(expiry);
    await advance(100);
    expect(
      screen.getByRole('button', { name: /bayar via midtrans snap/i })
    ).toBeVisible();
    await advance(120_000);
    expect(apiClient.get).toHaveBeenCalledTimes(2);
    expect(
      screen.queryByRole('button', { name: /bayar via midtrans snap/i })
    ).not.toBeInTheDocument();
  });

  it.each([401, 403])(
    'retains last state during a transient error and stops polling on %s',
    async (statusCode) => {
      vi.useFakeTimers();
      vi.mocked(apiClient.get)
        .mockResolvedValueOnce({
          transaction_status: 'settlement',
          target_status: 'PENDING_PAYMENT',
        })
        .mockRejectedValueOnce(new ApiError({ statusCode: 503, message: 'Sibuk' }))
        .mockRejectedValue(new ApiError({ statusCode, message: 'Akses ditolak' }));
      mountPending();
      await advance(3_100);
      expect(screen.getByRole('status')).toHaveTextContent(
        'Pesanan sedang dikonfirmasi.'
      );
      expect(screen.getByRole('button', { name: /coba lagi/i })).toBeVisible();
      await advance(3_100);
      expect(apiClient.get).toHaveBeenCalledTimes(3);
      await advance(120_000);
      expect(apiClient.get).toHaveBeenCalledTimes(3);
    }
  );

  it.each(['settlement', 'capture'])(
    'continues confirmation for %s past the deadline',
    async (transaction_status) => {
      vi.useFakeTimers();
      const expiry_time = new Date(Date.now() - 1_000).toISOString();
      vi.mocked(apiClient.get).mockResolvedValue({
        transaction_status,
        target_status: 'PENDING_PAYMENT',
        expiry_time,
      });
      mountPending(expiry_time);
      await advance(3_100);
      expect(screen.getByRole('status')).toHaveTextContent(
        'Pesanan sedang dikonfirmasi.'
      );
      expect(apiClient.get).toHaveBeenCalledTimes(2);
    }
  );

  it('resumes a pending payment after automatic session expiry and login by the same user', async () => {
    vi.useFakeTimers();
    const user = {
      id: 'same-patient',
      email: 'patient@example.test',
      full_name: 'Pasien',
      role: 'PATIENT',
      is_verified: true,
    } as const;
    const expiry_time = new Date(Date.now() - 1_000).toISOString();
    useAuthStore.getState().setSession(user, 'test-access');
    writePaymentMarker(user.id, 'ORDER-CHECK', { acceptedAt: Date.now() - 2_000 });
    useAuthStore.getState().clearAuth();
    useAuthStore.getState().setSession(user, 'renewed-test-access');
    vi.mocked(apiClient.get).mockResolvedValue({
      transaction_status: 'pending',
      target_status: 'PENDING_PAYMENT',
      expiry_time,
    });
    mountPending(expiry_time);
    await advance(3_100);
    expect(screen.getByRole('status')).toHaveTextContent('Pesanan sedang dikonfirmasi.');
    expect(
      screen.queryByRole('button', { name: /bayar via midtrans snap/i })
    ).not.toBeInTheDocument();
    expect(apiClient.get).toHaveBeenCalledTimes(1);
    await advance(56_800);
    expect(apiClient.get).toHaveBeenCalledTimes(1);
    await advance(200);
    expect(apiClient.get).toHaveBeenCalledTimes(2);
    act(() => screen.getByRole('button', { name: 'Periksa status pembayaran' }).click());
    await advance(1);
    expect(apiClient.get).toHaveBeenCalledTimes(3);
  });

  it('opens the link without claiming payment, rechecks on return and isolates the next order', async () => {
    queryClient.setDefaultOptions(productionQueryClient.getDefaultOptions());
    vi.mocked(apiClient.get).mockResolvedValue({
      id: 'pay-2',
      order_id: 'ORDER-HC-02',
      gross_amount: 150000,
      currency: 'IDR',
      transaction_status: 'pending',
      expiry_time: new Date(Date.now() + 900_000).toISOString(),
      patient_id: 'pat-1',
      service_type: 'CONSULTATION',
      target_status: 'PENDING_PAYMENT',
      created_at: '2026-12-19T00:00:00Z',
    });

    const openSpy = vi.fn();
    vi.stubGlobal('open', openSpy);
    const viewOrder = (orderId: string) => (
      <QueryClientProvider client={queryClient}>
        <PaymentModal
          isOpen
          onClose={vi.fn()}
          payment={{
            order_id: orderId,
            reference_code: 'CONS-001',
            total_amount: 150000,
            snap_token: '',
            redirect_url: 'https://app.sandbox.midtrans.com/snap/v2/vtweb/fallback',
          }}
        />
      </QueryClientProvider>
    );
    const view = render(viewOrder('ORDER-HC-02'));

    await userEvent.click(
      await screen.findByRole('button', { name: /bayar via midtrans snap/i })
    );
    expect(openSpy).toHaveBeenCalledWith(
      'https://app.sandbox.midtrans.com/snap/v2/vtweb/fallback',
      '_blank',
      'noopener,noreferrer'
    );

    expect(screen.getByRole('status')).toHaveTextContent(
      'Status pembayaran sedang diperiksa.'
    );
    expect(
      screen.queryByRole('button', { name: /bayar via midtrans snap/i })
    ).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /buka lagi tautan/i }));
    expect(openSpy).toHaveBeenCalledTimes(2);
    const calls = vi.mocked(apiClient.get).mock.calls.length;
    act(() => {
      focusManager.setFocused(false);
      focusManager.setFocused(true);
    });
    await waitFor(() => expect(apiClient.get).toHaveBeenCalledTimes(calls + 1));
    await userEvent.click(
      screen.getByRole('button', { name: /periksa status pembayaran/i })
    );
    await waitFor(() => expect(apiClient.get).toHaveBeenCalledTimes(calls + 2));
    view.rerender(viewOrder('ORDER-NEW'));
    expect(
      await screen.findByRole('button', { name: /bayar via midtrans snap/i })
    ).toBeVisible();
    expect(
      screen.queryByRole('button', { name: /periksa status pembayaran/i })
    ).not.toBeInTheDocument();
  });
});
