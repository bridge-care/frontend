import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';
import { useAuthStore } from '@/stores/authStore';
import { ProtectedRoute } from './ProtectedRoute';

describe('ProtectedRoute', () => {
  beforeEach(() => {
    useAuthStore.setState({
      user: null,
      accessToken: null,
      isAuthenticated: false,
      isBootstrapping: false,
    });
  });

  it('menampilkan skeleton saat bootstrapping sesi berlangsung', () => {
    useAuthStore.setState({ isBootstrapping: true });
    const { container } = render(
      <MemoryRouter>
        <ProtectedRoute>
          <div>Konten Privat</div>
        </ProtectedRoute>
      </MemoryRouter>
    );
    expect(screen.queryByText('Konten Privat')).not.toBeInTheDocument();
    expect(container.querySelector('.animate-pulse')).toBeInTheDocument();
  });

  it('menampilkan fallback kustom saat belum login', () => {
    render(
      <MemoryRouter>
        <ProtectedRoute fallback={<div>Silakan Masuk</div>}>
          <div>Konten Privat</div>
        </ProtectedRoute>
      </MemoryRouter>
    );
    expect(screen.getByText('Silakan Masuk')).toBeInTheDocument();
  });

  it('mengarahkan ke halaman login saat belum terautentikasi tanpa fallback', () => {
    render(
      <MemoryRouter initialEntries={['/booking']}>
        <Routes>
          <Route
            path="/booking"
            element={
              <ProtectedRoute>
                <div>Konten Privat</div>
              </ProtectedRoute>
            }
          />
          <Route path="/auth/login" element={<div>Halaman Login</div>} />
        </Routes>
      </MemoryRouter>
    );
    expect(screen.getByText('Halaman Login')).toBeInTheDocument();
  });

  it('merender konten anak saat sesi sudah aktif', () => {
    useAuthStore.setState({
      user: {
        id: 'u-1',
        email: 'p@bridgecare.id',
        full_name: 'Pasien',
        role: 'PATIENT',
        is_verified: true,
      },
      accessToken: 'tok-mem',
      isAuthenticated: true,
    });
    render(
      <MemoryRouter>
        <ProtectedRoute>
          <div>Konten Privat</div>
        </ProtectedRoute>
      </MemoryRouter>
    );
    expect(screen.getByText('Konten Privat')).toBeInTheDocument();
  });
});
