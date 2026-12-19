import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { DashboardPage } from './DashboardPage';
import { useAuthStore } from '@/stores/authStore';
import { apiClient } from '@/lib/apiClient';

vi.mock('@/lib/apiClient', () => ({
  apiClient: {
    get: vi.fn(),
    getPaginated: vi.fn(),
  },
  ApiError: class ApiError extends Error {
    statusCode = 500;
    requestId = 'req-err-1234';
  },
}));

describe('DashboardPage Component', () => {
  let queryClient: QueryClient;

  beforeEach(() => {
    queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    useAuthStore.getState().clearAuth();
    vi.clearAllMocks();
  });

  it('renders real API service overview for guest users', async () => {
    vi.mocked(apiClient.get).mockResolvedValueOnce([
      {
        id: 'svc-1',
        service_name: 'Perawatan Luka Steril',
        category: 'Nursing',
        base_rate: 180000,
        is_active: true,
      },
    ]);
    vi.mocked(apiClient.getPaginated).mockResolvedValueOnce({
      data: [],
      meta: {
        page: 1,
        limit: 6,
        total_records: 3,
        total_pages: 1,
        timestamp: '',
        request_id: '',
      },
    });

    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <DashboardPage />
        </MemoryRouter>
      </QueryClientProvider>
    );

    await waitFor(() => {
      expect(screen.getByText('Perawatan Luka Steril')).toBeInTheDocument();
    });
    expect(screen.getByText('3')).toBeInTheDocument();
  });

  it('renders admin operational metrics when authenticated as ADMIN', async () => {
    useAuthStore.getState().setSession(
      {
        id: 'adm-1',
        email: 'admin@bridgecare.id',
        full_name: 'Platform Admin',
        role: 'ADMIN',
        is_verified: true,
      },
      'adm-tok'
    );

    vi.mocked(apiClient.get).mockResolvedValueOnce({
      active_bookings: 7,
      active_consultations: 2,
      active_ambulance_requests: 1,
      pending_provider_verifications: 4,
      requires_refund_count: 1,
      available_fleets: 2,
      dispatched_fleets: 0,
      ledger_balance: 500000,
    });

    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <DashboardPage />
        </MemoryRouter>
      </QueryClientProvider>
    );

    await waitFor(() => {
      expect(screen.getByText('Halo, Platform Admin')).toBeInTheDocument();
      expect(screen.getByText('7')).toBeInTheDocument();
      expect(screen.getByText('4')).toBeInTheDocument();
    });
  });

  it('renders role overview and quick actions for PATIENT, NURSE, DISPATCHER, and DRIVER', async () => {
    const roles = [
      { role: 'PATIENT' as const, label: 'Buat Reservasi' },
      { role: 'NURSE' as const, label: 'Kelola Kunjungan' },
      { role: 'DISPATCHER' as const, label: 'Buka Radar Armada' },
      { role: 'AMBULANCE_DRIVER' as const, label: 'Buka Konsol Pengemudi' },
      { role: 'ADMIN' as const, label: 'Buka Konsol Admin' },
    ];

    for (const item of roles) {
      useAuthStore.getState().setSession(
        {
          id: `u-${item.role}`,
          email: `${item.role.toLowerCase()}@bridgecare.id`,
          full_name: `Pengguna ${item.role}`,
          role: item.role,
          is_verified: true,
        },
        'tok'
      );
      vi.mocked(apiClient.get).mockResolvedValue(
        item.role === 'ADMIN'
          ? {
              active_bookings: 1,
              active_consultations: 1,
              active_ambulance_requests: 0,
              pending_provider_verifications: 1,
              requires_refund_count: 0,
              available_fleets: 2,
              dispatched_fleets: 0,
              ledger_balance: 100000,
            }
          : [{ id: 'f-1', operational_status: 'AVAILABLE' }]
      );
      vi.mocked(apiClient.getPaginated).mockResolvedValue({
        data: [
          {
            id: 'row-1',
            booking_code: 'BK-01',
            service_address: 'Jl. A',
            status: 'CONFIRMED',
            total_price: 150000,
            request_code: 'AMB-01',
            pickup_address: 'Jl. B',
          },
        ],
        meta: {
          page: 1,
          limit: 10,
          total_records: 1,
          total_pages: 1,
          timestamp: '',
          request_id: '',
        },
      });

      const view = render(
        <QueryClientProvider
          client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
        >
          <MemoryRouter>
            <DashboardPage />
          </MemoryRouter>
        </QueryClientProvider>
      );
      const actionBtn = await screen.findByRole('button', { name: item.label });
      actionBtn.click();
      view.unmount();
    }
  });

  it('renders error retry on guest overview when services API fails', async () => {
    vi.mocked(apiClient.get).mockRejectedValueOnce(new Error('Gagal'));
    vi.mocked(apiClient.getPaginated).mockResolvedValueOnce({
      data: [],
      meta: {
        page: 1,
        limit: 6,
        total_records: 0,
        total_pages: 1,
        timestamp: '',
        request_id: '',
      },
    });
    render(
      <QueryClientProvider
        client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
      >
        <MemoryRouter>
          <DashboardPage />
        </MemoryRouter>
      </QueryClientProvider>
    );
    expect(await screen.findByText('Gagal Memuat Daftar Layanan')).toBeInTheDocument();
  });
});
