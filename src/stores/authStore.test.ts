import { describe, it, expect, beforeEach } from 'vitest';
import { useAuthStore } from './authStore';

describe('useAuthStore', () => {
  beforeEach(() => {
    useAuthStore.getState().clearAuth();
  });

  it('initializes with null user and unauthenticated status', () => {
    const state = useAuthStore.getState();
    expect(state.user).toBeNull();
    expect(state.accessToken).toBeNull();
    expect(state.isAuthenticated).toBe(false);
  });

  it('sets session in memory without touching localStorage', () => {
    useAuthStore.getState().setSession(
      {
        id: 'USR-01',
        email: 'dokter@bridgecare.id',
        role: 'DOCTOR',
        full_name: 'Dr. Hendra Gunawan',
        is_verified: true,
      },
      'mem-jwt-token'
    );

    const state = useAuthStore.getState();
    expect(state.isAuthenticated).toBe(true);
    expect(state.accessToken).toBe('mem-jwt-token');
    expect(state.user?.full_name).toBe('Dr. Hendra Gunawan');
    expect(localStorage.getItem('access_token')).toBeNull();
  });

  it('clears authentication state and memory token', () => {
    useAuthStore.getState().setSession(
      {
        id: 'USR-02',
        email: 'pasien@bridgecare.id',
        role: 'PATIENT',
        full_name: 'Ani Suryani',
        is_verified: true,
      },
      'mem-jwt-token-2'
    );

    useAuthStore.getState().clearAuth();
    const state = useAuthStore.getState();
    expect(state.user).toBeNull();
    expect(state.accessToken).toBeNull();
    expect(state.isAuthenticated).toBe(false);
  });
});
