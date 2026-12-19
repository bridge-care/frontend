import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, it, expect, beforeEach } from 'vitest';
import { RoleGuard } from './RoleGuard';
import { useAuthStore } from '@/stores/authStore';

describe('RoleGuard Component', () => {
  beforeEach(() => {
    useAuthStore.getState().clearAuth();
  });

  it('denies access when role is outside allowedRoles including AMBULANCE_DRIVER', () => {
    useAuthStore.getState().setSession(
      {
        id: 'u-1',
        email: 'driver@bridgecare.id',
        full_name: 'Agus',
        role: 'AMBULANCE_DRIVER',
        is_verified: true,
      },
      'tok'
    );

    render(
      <MemoryRouter>
        <RoleGuard allowedRoles={['ADMIN']}>
          <div>Panel Admin</div>
        </RoleGuard>
      </MemoryRouter>
    );

    expect(screen.getByText('Akses Ditolak')).toBeInTheDocument();
    expect(screen.getByText(/AMBULANCE_DRIVER/)).toBeInTheDocument();
    expect(screen.queryByText('Panel Admin')).not.toBeInTheDocument();
  });

  it('renders children when user role is authorized', () => {
    useAuthStore.getState().setSession(
      {
        id: 'u-2',
        email: 'disp@bridgecare.id',
        full_name: 'Rina',
        role: 'DISPATCHER',
        is_verified: true,
      },
      'tok'
    );

    render(
      <MemoryRouter>
        <RoleGuard allowedRoles={['DISPATCHER', 'ADMIN']}>
          <div>Radar Armada</div>
        </RoleGuard>
      </MemoryRouter>
    );

    expect(screen.getByText('Radar Armada')).toBeInTheDocument();
  });
});
