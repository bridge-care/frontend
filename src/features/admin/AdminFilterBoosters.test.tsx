import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { FinancialAuditLedger } from './FinancialAuditLedger';
import { OperationsMetricsDashboard } from './OperationsMetricsDashboard';
import { ProviderApprovalTable } from './ProviderApprovalTable';
import {
  getOperationalMetrics,
  listAdminProviders,
  listAuditLogs,
  listLedgerEntries,
} from './api';

vi.mock('./api', () => ({
  getOperationalMetrics: vi.fn(),
  listAuditLogs: vi.fn(),
  listLedgerEntries: vi.fn(),
  processManualRefund: vi.fn(),
  listAdminProviders: vi.fn(),
  verifyAdminProvider: vi.fn(),
}));

function wrap(ui: React.ReactElement) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <MemoryRouter>{ui}</MemoryRouter>
    </QueryClientProvider>
  );
}

describe('Admin filter & cursor boosters', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('menerapkan filter status dan peran pada ProviderApprovalTable', async () => {
    const user = userEvent.setup();
    vi.mocked(listAdminProviders).mockResolvedValue({
      data: [],
      meta: {
        timestamp: '',
        request_id: '',
        page: 1,
        limit: 10,
        total_records: 0,
        total_pages: 1,
      },
    });
    wrap(<ProviderApprovalTable />);
    await user.selectOptions(
      screen.getByLabelText(/Filter status verifikasi/i),
      'VERIFIED'
    );
    await user.selectOptions(screen.getByLabelText(/Filter profesi mitra/i), 'DOCTOR');
    await waitFor(() => {
      expect(listAdminProviders).toHaveBeenLastCalledWith(
        expect.objectContaining({ verification_status: 'VERIFIED', role: 'DOCTOR' })
      );
    });
  });

  it('menerapkan filter entitas dan navigasi kursor mundur pada OperationsMetricsDashboard dan FinancialAuditLedger', async () => {
    const user = userEvent.setup();
    vi.mocked(getOperationalMetrics).mockResolvedValue({
      active_bookings: 1,
      active_consultations: 1,
      active_ambulance_requests: 0,
      pending_provider_verifications: 0,
      requires_refund_count: 0,
      available_fleets: 2,
      dispatched_fleets: 0,
      ledger_balance: '100000',
    });
    vi.mocked(listAuditLogs).mockResolvedValue({
      data: [
        {
          id: 'log-x',
          actor_name: 'Admin',
          user_role: 'ADMIN',
          action: 'TEST',
          description: 'Test audit',
          entity_type: 'PAYMENT',
          entity_id: 'pay-x',
          created_at: '2026-12-01T10:00:00Z',
        },
      ],
      meta: {
        timestamp: '',
        request_id: '',
        limit: 10,
        next_cursor: 'c-2',
        has_more: true,
      },
    });

    const dash = wrap(<OperationsMetricsDashboard />);
    await user.selectOptions(screen.getByLabelText(/Filter entitas audit/i), 'PAYMENT');
    await user.click(await screen.findByRole('button', { name: /Berikutnya/i }));
    await user.click(await screen.findByRole('button', { name: /Sebelumnya/i }));
    await waitFor(() => {
      expect(listAuditLogs).toHaveBeenCalledWith(
        expect.objectContaining({ entity_type: 'PAYMENT', cursor: 'c-2' })
      );
    });
    dash.unmount();

    vi.mocked(listLedgerEntries).mockResolvedValue({
      data: [
        {
          id: 'led-x',
          order_id: 'ORDER-X',
          entry_type: 'DEBIT',
          amount: '100000',
          balance_after: '900000',
          reason_code: 'REFUND',
          created_at: '2026-12-01T10:00:00Z',
        },
      ],
      meta: {
        timestamp: '',
        request_id: '',
        limit: 10,
        next_cursor: 'l-2',
        has_more: true,
      },
    });
    wrap(<FinancialAuditLedger />);
    await user.type(screen.getByLabelText(/Cari Nomor Pesanan/i), 'ORDER-X');
    await user.selectOptions(screen.getByLabelText(/Tipe Mutasi/i), 'DEBIT');
    await user.click(await screen.findByRole('button', { name: /Berikutnya/i }));
    await user.click(await screen.findByRole('button', { name: /Sebelumnya/i }));
    await waitFor(() => {
      expect(listLedgerEntries).toHaveBeenCalledWith(
        expect.objectContaining({
          order_id: 'ORDER-X',
          entry_type: 'DEBIT',
          cursor: 'l-2',
        })
      );
    });
  });
});
