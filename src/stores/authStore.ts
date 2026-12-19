import { create } from 'zustand';
import type { UserProfile } from '@/types';

interface AuthState {
  user: UserProfile | null;
  accessToken: string | null;
  isAuthenticated: boolean;
  isBootstrapping: boolean;
  setSession: (user: UserProfile, accessToken: string) => void;
  setAccessToken: (accessToken: string | null) => void;
  setUser: (user: UserProfile | null) => void;
  setBootstrapping: (value: boolean) => void;
  clearAuth: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  accessToken: null,
  isAuthenticated: false,
  isBootstrapping: true,
  setSession: (user, accessToken) =>
    set({
      user,
      accessToken,
      isAuthenticated: true,
      isBootstrapping: false,
    }),
  setAccessToken: (accessToken) =>
    set((state) => ({
      accessToken,
      isAuthenticated: Boolean(accessToken) && state.user !== null,
    })),
  setUser: (user) =>
    set({
      user,
      isAuthenticated: user !== null,
      isBootstrapping: false,
    }),
  setBootstrapping: (value) => set({ isBootstrapping: value }),
  clearAuth: () =>
    set({
      user: null,
      accessToken: null,
      isAuthenticated: false,
      isBootstrapping: false,
    }),
}));
