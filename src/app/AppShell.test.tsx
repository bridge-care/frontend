import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { AppShell } from './AppShell';
import { useAuthStore } from '@/stores/authStore';
import { apiClient } from '@/lib/apiClient';
import { readPaymentMarker, writePaymentMarker } from '@/lib/paymentSession';

vi.mock('@/lib/apiClient', () => ({
  apiClient: {
    post: vi.fn(),
  },
}));

describe('AppShell Navigation & Logout', () => {
  let queryClient: QueryClient;

  beforeEach(() => {
    queryClient = new QueryClient();
    useAuthStore.getState().clearAuth();
    vi.clearAllMocks();
  });

  it('filters role links and executes backend logout', async () => {
    useAuthStore.getState().setSession(
      {
        id: 'drv-1',
        email: 'driver@bridgecare.id',
        full_name: 'Agus Santoso',
        role: 'AMBULANCE_DRIVER',
        is_verified: true,
      },
      'drv-tok'
    );
    vi.mocked(apiClient.post).mockResolvedValueOnce(null);
    writePaymentMarker('drv-1', 'ORDER-TEST', { acceptedAt: Date.now() });

    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter initialEntries={['/']}>
          <Routes>
            <Route path="/" element={<AppShell />}>
              <Route index element={<div>Isi Beranda</div>} />
              <Route path="auth/login" element={<div>Halaman Masuk</div>} />
            </Route>
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>
    );

    expect(screen.getByText('Tugas Ambulans')).toBeInTheDocument();
    expect(screen.queryByText('Administrasi')).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: /keluar/i }));

    await waitFor(() => {
      expect(apiClient.post).toHaveBeenCalledWith('/api/v1/auth/logout', undefined, {
        skipAuthRefresh: true,
      });
      expect(useAuthStore.getState().isAuthenticated).toBe(false);
      expect(readPaymentMarker('drv-1', 'ORDER-TEST')).toBeUndefined();
      expect(screen.getByText('Halaman Masuk')).toBeInTheDocument();
    });
  });
});
