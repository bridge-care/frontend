import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Activity } from 'lucide-react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { StatCard } from '@/components/ui/StatCard';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { sortTableRows } from '@/components/ui/dataTableSort';
import {
  ApiError,
  canRetryOperation,
  shouldRetryErrorResponse,
} from '@/lib/apiHttpHelpers';
import { apiClient } from '@/lib/apiClient';
import type { SystemStatus } from '@/types';
import { PaymentModal } from './PaymentModal';
import type { MidtransSnapCallbacks } from './snapLoader';

describe('StatCard, StatusBadge, and PaymentModal branches', () => {
  afterEach(() => {
    delete window.snap;
    vi.restoreAllMocks();
  });

  it('merender trend up, down, dan neutral pada StatCard serta fallback StatusBadge', () => {
    render(
      <div>
        <StatCard
          title="Naik"
          value={10}
          subValue="minggu ini"
          trend={{ value: '+5%', direction: 'up' }}
          icon={<Activity />}
        />
        <StatCard
          title="Turun"
          value={3}
          trend={{ value: '-2%', direction: 'down' }}
          icon={<Activity />}
        />
        <StatCard
          title="Stabil"
          value={7}
          trend={{ value: '0%', direction: 'neutral' }}
          icon={<Activity />}
        />
        <StatusBadge status={'CUSTOM_UNKNOWN' as SystemStatus} />
      </div>
    );

    expect(screen.getByText('+5%')).toBeInTheDocument();
    expect(screen.getByText('-2%')).toBeInTheDocument();
    expect(screen.getByText('0%')).toBeInTheDocument();
    expect(screen.getByText('CUSTOM_UNKNOWN')).toBeInTheDocument();
  });

  it('menjalankan seluruh callback window.snap.pay serta fallback token kosong pada PaymentModal', async () => {
    const user = userEvent.setup();
    let capturedCallbacks: MidtransSnapCallbacks | undefined;
    window.snap = {
      pay: vi.fn((_token, cbs) => {
        capturedCallbacks = cbs;
      }),
    };
    const onPaymentSettled = vi.fn();
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const openSpy = vi.spyOn(window, 'open').mockImplementation(() => null);
    vi.spyOn(apiClient, 'get').mockResolvedValue({
      transaction_status: 'pending',
      target_status: 'PENDING_PAYMENT',
    });

    const view = render(
      <QueryClientProvider client={qc}>
        <PaymentModal
          isOpen
          onClose={vi.fn()}
          onPaymentSettled={onPaymentSettled}
          payment={{
            order_id: 'ORDER-SNAP-1',
            reference_code: 'BK-SNAP',
            total_amount: 150000,
            snap_token: 'snap-token-ok',
            redirect_url: 'https://app.sandbox.midtrans.com/snap/v2/vtweb/1',
            service_type: 'BOOKING',
            initial_status: 'PENDING_PAYMENT',
          }}
        />
      </QueryClientProvider>
    );

    await user.click(
      await screen.findByRole('button', { name: /Bayar via Midtrans Snap/i })
    );
    await waitFor(() => {
      expect(window.snap?.pay).toHaveBeenCalledWith('snap-token-ok', expect.any(Object));
    });
    capturedCallbacks?.onPending?.({});
    capturedCallbacks?.onClose?.();
    capturedCallbacks?.onError?.({});
    expect(onPaymentSettled).not.toHaveBeenCalled();

    await user.click(
      screen.getByRole('button', { name: /Buka Tautan Pembayaran Langsung/i })
    );
    expect(openSpy).toHaveBeenCalled();
    view.unmount();

    delete window.snap;
    render(
      <QueryClientProvider client={qc}>
        <PaymentModal
          isOpen
          onClose={vi.fn()}
          payment={{
            order_id: 'ORDER-EMPTY',
            reference_code: 'BK-EMPTY',
            total_amount: 100000,
            snap_token: '',
            redirect_url: '',
            service_type: 'BOOKING',
            initial_status: 'PENDING_PAYMENT',
          }}
        />
      </QueryClientProvider>
    );
    await user.click(
      await screen.findByRole('button', { name: /Bayar via Midtrans Snap/i })
    );
    expect(
      await screen.findByText(/Token dan tautan pembayaran Midtrans tidak tersedia/i)
    ).toBeInTheDocument();
  });

  it('menjalankan seluruh cabang sortTableRows dan shouldRetryErrorResponse', () => {
    const rows = [
      { id: '1', score: 20, note: null as string | null },
      { id: '2', score: 5, note: 'ada' },
    ];
    expect(sortTableRows(rows, undefined, 'asc')).toEqual(rows);
    expect(sortTableRows(rows, { sortValue: (r) => r.score }, 'asc')[0].id).toBe('2');
    expect(sortTableRows(rows, { accessorKey: 'score' }, 'desc')[0].id).toBe('1');
    expect(sortTableRows(rows, { accessorKey: 'note' }, 'asc')[0].id).toBe('1');

    expect(canRetryOperation('GET')).toBe(true);
    expect(canRetryOperation('POST')).toBe(false);
    expect(canRetryOperation('POST', 'idem-1')).toBe(true);

    const err429Ok = new ApiError({
      statusCode: 429,
      message: 'limit',
      retryAfterSeconds: 2,
    });
    const err429Long = new ApiError({
      statusCode: 429,
      message: 'limit',
      retryAfterSeconds: 20,
    });
    const err504 = new ApiError({ statusCode: 504, message: 'timeout' });
    const err400 = new ApiError({ statusCode: 400, message: 'bad' });

    expect(shouldRetryErrorResponse(err429Ok, 0, 2, 'GET')).toBe(2000);
    expect(shouldRetryErrorResponse(err429Long, 0, 2, 'GET')).toBeNull();
    expect(shouldRetryErrorResponse(err504, 0, 2, 'POST', 'k')).toBe(350);
    expect(shouldRetryErrorResponse(err400, 0, 2, 'GET')).toBeNull();
    expect(shouldRetryErrorResponse(err504, 2, 2, 'GET')).toBeNull();
  });
});
