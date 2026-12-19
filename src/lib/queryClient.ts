import { QueryClient } from '@tanstack/react-query';
import { useAuthStore } from '@/stores/authStore';
import { ApiError } from './apiClient';

const NON_RETRYABLE_STATUSES = new Set([400, 401, 403, 404, 409, 422]);

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5,
      gcTime: 1000 * 60 * 30,
      retry: (failureCount, error) => {
        if (error instanceof ApiError && NON_RETRYABLE_STATUSES.has(error.statusCode)) {
          return false;
        }
        return failureCount < 2;
      },
      retryDelay: (attemptIndex, error) => {
        if (
          error instanceof ApiError &&
          error.retryAfterSeconds !== undefined &&
          error.retryAfterSeconds > 0
        ) {
          return Math.min(error.retryAfterSeconds * 1000, 30000);
        }
        return Math.min(1000 * 2 ** attemptIndex, 10000);
      },
      refetchOnWindowFocus: false,
    },
  },
});

let lastUserId: string | null = useAuthStore.getState().user?.id ?? null;

useAuthStore.subscribe((state) => {
  const nextUserId = state.user?.id ?? null;
  if (lastUserId !== null && lastUserId !== nextUserId) {
    queryClient.clear();
  }
  lastUserId = nextUserId;
});
