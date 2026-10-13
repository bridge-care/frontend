import { describe, it, expect, beforeEach } from 'vitest';
import { useAuthStore } from './authStore';

describe('useAuthStore', () => {
  beforeEach(() => {
    useAuthStore.getState().clearAuth();
  });

  it('initializes with null user and unauthenticated status', () => {
    const state = useAuthStore.getState();
    expect(state.user).toBeNull();
    expect(state.isAuthenticated).toBe(false);
  });

  it('sets user and updates isAuthenticated to true', () => {
    useAuthStore.getState().setUser({
      id: 'USR-01',
      email: 'dokter@bridgecare.id',
      role: 'DOCTOR',
      fullName: 'Dr. Hendra Gunawan',
    });

    const state = useAuthStore.getState();
    expect(state.isAuthenticated).toBe(true);
    expect(state.user?.fullName).toBe('Dr. Hendra Gunawan');
  });

  it('clears authentication state', () => {
    useAuthStore.getState().setUser({
      id: 'USR-02',
      email: 'pasien@bridgecare.id',
      role: 'PATIENT',
      fullName: 'Ani Suryani',
    });

    useAuthStore.getState().clearAuth();
    const state = useAuthStore.getState();
    expect(state.user).toBeNull();
    expect(state.isAuthenticated).toBe(false);
  });
});
