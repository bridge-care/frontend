import { useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '@/stores/authStore';
import { logoutUser } from './api';

export function useLogout() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const clearAuth = useAuthStore((state) => state.clearAuth);

  const logout = async () => {
    try {
      await logoutUser();
    } catch {
      clearAuth();
    } finally {
      clearAuth();
      queryClient.clear();
      navigate('/auth/login');
    }
  };

  return { logout };
}
