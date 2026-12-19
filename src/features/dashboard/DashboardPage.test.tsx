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
});
