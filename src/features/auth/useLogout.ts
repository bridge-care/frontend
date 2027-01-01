import { useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { clearPaymentMarkers } from '@/lib/paymentSession';
import { useAuthStore } from '@/stores/authStore';
import { logoutUser } from './api';

export function useLogout() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const clearAuth = useAuthStore((state) => state.clearAuth);

  const logout = async () => {
    const userId = useAuthStore.getState().user?.id;
    try {
      await logoutUser();
    } catch {
      clearAuth();
    } finally {
      if (userId) clearPaymentMarkers(userId);
      clearAuth();
      queryClient.clear();
      navigate('/auth/login');
    }
  };

  return { logout };
}
