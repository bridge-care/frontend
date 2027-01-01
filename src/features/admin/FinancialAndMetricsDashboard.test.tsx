import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '@/lib/apiClient';
import { FinancialAuditLedger } from './FinancialAuditLedger';
import { OperationsMetricsDashboard } from './OperationsMetricsDashboard';
import {
  getOperationalMetrics,
  listAuditLogs,
  listLedgerEntries,
  processManualRefund,
} from './api';

vi.mock('./api', () => ({
  getOperationalMetrics: vi.fn(),
  listAuditLogs: vi.fn(),
  listLedgerEntries: vi.fn(),
  processManualRefund: vi.fn(),
}));

function renderWithClient(ui: React.ReactElement) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter>{ui}</MemoryRouter>
    </QueryClientProvider>
  );
}

describe('OperationsMetricsDashboard & FinancialAuditLedger', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('menampilkan kartu KPI operasional dan paginasi kursor log audit', async () => {
    const user = userEvent.setup();
    vi.mocked(getOperationalMetrics).mockResolvedValue({
      active_bookings: 12,
      active_consultations: 5,
      active_ambulance_requests: 2,
      pending_provider_verifications: 4,
      requires_refund_count: 1,
      available_fleets: 6,
      dispatched_fleets: 2,
      ledger_balance: '4500000',
    });
    vi.mocked(listAuditLogs)
      .mockResolvedValueOnce({
        data: [
          {
            id: 'log-1',
            actor_name: 'Admin Utama',
            user_role: 'ADMIN',
            action: 'VERIFY_PROVIDER',
            entity_type: 'PROVIDER',
            description: 'Menyetujui STR perawat',
            entity_id: 'prov-1',
            created_at: '2026-12-01T10:00:00Z',
          },
        ],
        meta: {
          timestamp: '2026-12-01T10:00:00Z',
          request_id: 'req-log-1',
          limit: 10,
          next_cursor: 'cur-2',
          has_more: true,
        },
      })
      .mockResolvedValueOnce({
        data: [
          {
            id: 'log-2',
            actor_name: 'Admin Utama',
            user_role: 'ADMIN',
            action: 'MANUAL_REFUND',
            entity_type: 'PAYMENT',
            description: 'Menyelesaikan refund manual',
            entity_id: 'pay-1',
            created_at: '2026-12-01T09:00:00Z',
          },
        ],
        meta: {
          timestamp: '2026-12-01T09:00:00Z',
          request_id: 'req-log-2',
          limit: 10,
          next_cursor: '',
          has_more: false,
        },
      });

    renderWithClient(<OperationsMetricsDashboard />);
    expect(await screen.findByText('Reservasi Aktif')).toBeInTheDocument();
    expect(screen.getByText('Telekonsultasi Aktif')).toBeInTheDocument();
    expect(screen.getByText('Panggilan Ambulans Aktif')).toBeInTheDocument();
    expect(screen.getByText('Antrean Verifikasi Nakes')).toBeInTheDocument();
    expect(screen.getByText('Perlu Refund Manual')).toBeInTheDocument();
    expect(screen.getByText('Armada Siaga')).toBeInTheDocument();
    expect(screen.getByText(/Sedang bertugas: 2/)).toBeInTheDocument();
    expect(screen.getByText('Saldo Ledger')).toBeInTheDocument();
    expect(screen.getByText(/4\.500\.000/)).toBeInTheDocument();
    expect(await screen.findByText('VERIFY_PROVIDER')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Berikutnya/i }));
    expect(await screen.findByText('MANUAL_REFUND')).toBeInTheDocument();
    expect(listAuditLogs).toHaveBeenLastCalledWith(
      expect.objectContaining({ cursor: 'cur-2' })
    );
  });

  it('memuat ledger kursor dan memproses refund manual dengan Idempotency-Key', async () => {
    const user = userEvent.setup();
    vi.mocked(listLedgerEntries)
      .mockResolvedValueOnce({
        data: [
          {
            id: 'led-1',
            order_id: 'ORDER-AMB-900',
            entry_type: 'CREDIT',
            amount: '250000',
            balance_after: '4500000',
            reason_code: 'SETTLEMENT',
            created_at: '2026-12-01T10:00:00Z',
          },
        ],
        meta: {
          timestamp: '2026-12-01T10:00:00Z',
          request_id: 'req-led-1',
          limit: 10,
          next_cursor: 'led-cur-2',
          has_more: true,
        },
      })
      .mockResolvedValue({
        data: [
          {
            id: 'led-2',
            order_id: 'ORDER-HC-901',
            entry_type: 'DEBIT',
            amount: '250000',
            balance_after: '4250000',
            reason_code: 'MANUAL_REFUND',
            created_at: '2026-12-01T11:00:00Z',
          },
        ],
        meta: {
          timestamp: '2026-12-01T11:00:00Z',
          request_id: 'req-led-2',
          limit: 10,
          next_cursor: '',
          has_more: false,
        },
      });
    vi.mocked(processManualRefund)
      .mockRejectedValueOnce(
        new ApiError({
          statusCode: 409,
          code: 'CONFLICT',
          message: 'Order is not eligible for refund',
          requestId: 'req-rf-err',
        })
      )
      .mockResolvedValueOnce({
        order_id: 'ORDER-AMB-900',
        refund_status: 'REFUNDED',
        refunded_amount: '250000',
        processed_at: '2026-12-01T11:30:00Z',
      });

    renderWithClient(<FinancialAuditLedger />);
    expect(await screen.findByText('ORDER-AMB-900')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /^Proses Refund$/i }));
    await user.type(
      await screen.findByLabelText(/Alasan & Referensi Pengembalian/i),
      'Transfer balik BCA'
    );
    await user.click(screen.getByRole('button', { name: /Konfirmasi Refund Selesai/i }));
    expect(
      await screen.findByText(/pesanan tidak berstatus perlu pengembalian dana/i)
    ).toBeInTheDocument();
    expect(screen.getByText(/req-rf-e/)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Konfirmasi Refund Selesai/i }));
    await waitFor(() => {
      expect(
        screen.getByText(/Refund transaksi ORDER-AMB-900 sebesar Rp 250\.000 selesai/i)
      ).toBeInTheDocument();
    });
    const firstKey = vi.mocked(processManualRefund).mock.calls[0][1];
    const secondKey = vi.mocked(processManualRefund).mock.calls[1][1];
    expect(firstKey).toBeTruthy();
    expect(secondKey).toBeTruthy();
    expect(firstKey).not.toBe(secondKey);
  });
});
