import { useAuthStore } from '@/stores/authStore';
import type {
  CursorMeta,
  CursorResult,
  PaginatedResult,
  PaginationMeta,
  UserProfile,
  UserRole,
} from '@/types';
import {
  ApiError,
  type ApiRequestOptions,
  DEFAULT_CURSOR_META,
  DEFAULT_PAGINATION_META,
  type EnvelopePayload,
  type MeEndpointPayload,
  buildHeaders,
  canRetryOperation,
  isAuthBypassPath,
  normalizeEndpoint,
  parseErrorResponse,
  parseRetryAfterSeconds,
  serializeBody,
  shouldRetryErrorResponse,
  sleep,
} from './apiHttpHelpers';
import { generateRequestId, generateTraceparent } from './correlation';

export { ApiError, parseRetryAfterSeconds, type ApiRequestOptions };

const BASE_URL = import.meta.env.VITE_API_URL || '/api';

let refreshInFlight: Promise<string | null> | null = null;

export async function refreshAccessTokenSingleFlight(): Promise<string | null> {
  if (refreshInFlight) {
    return refreshInFlight;
  }

  refreshInFlight = (async () => {
    try {
      const response = await fetch(`${BASE_URL}/v1/auth/refresh`, {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          'X-Request-ID': generateRequestId(),
          traceparent: generateTraceparent(),
        },
      });
      if (!response.ok) {
        useAuthStore.getState().clearAuth();
        return null;
      }
      const json = (await response.json()) as EnvelopePayload<{ access_token?: string }>;
      const nextToken = json?.data?.access_token;
      if (!nextToken) {
        useAuthStore.getState().clearAuth();
        return null;
      }
      useAuthStore.getState().setAccessToken(nextToken);
      return nextToken;
    } catch {
      useAuthStore.getState().clearAuth();
      return null;
    } finally {
      refreshInFlight = null;
    }
  })();

  return refreshInFlight;
}

export async function bootstrapAuthSession(): Promise<void> {
  const store = useAuthStore.getState();
  store.setBootstrapping(true);
  try {
    const token = await refreshAccessTokenSingleFlight();
    if (!token) return;
    const me = await apiClient.get<MeEndpointPayload>('/api/v1/auth/me', {
      skipAuthRefresh: true,
    });
    const profile: UserProfile = {
      id: me.id,
      provider_id: me.provider?.id ?? null,
      email: me.email,
      full_name: me.full_name,
      role: me.role as UserRole,
      is_verified: me.provider ? me.provider.is_verified : true,
    };
    useAuthStore.getState().setSession(profile, token);
  } catch {
    useAuthStore.getState().clearAuth();
  } finally {
    useAuthStore.getState().setBootstrapping(false);
  }
}

async function requestEnvelope<T, TMeta = Record<string, unknown>>(
  endpoint: string,
  options: ApiRequestOptions = {}
): Promise<{ data: T; meta?: TMeta }> {
  const normalized = normalizeEndpoint(endpoint);
  const method = (options.method || 'GET').toUpperCase();
  const maxRetries = options.maxRetries ?? 1;
  let hasRefreshed = false;

  for (let attempt = 0; attempt <= maxRetries; attempt += 1) {
    const requestId = generateRequestId();
    const traceparent = generateTraceparent();
    const token = useAuthStore.getState().accessToken;
    const headers = buildHeaders(options, requestId, traceparent, token);

    let response: Response;
    try {
      response = await fetch(`${BASE_URL}${normalized}`, {
        ...options,
        method,
        headers,
        body: serializeBody(options.body),
        credentials: 'include',
      });
    } catch (networkErr) {
      if (attempt < maxRetries && canRetryOperation(method, options.idempotencyKey)) {
        await sleep(300 * (attempt + 1));
        continue;
      }
      throw new ApiError({
        message:
          networkErr instanceof Error
            ? networkErr.message
            : 'Koneksi jaringan gagal. Periksa sambungan Anda.',
        statusCode: 0,
        code: 'NETWORK_ERROR',
        requestId,
        traceparent,
      });
    }

    if (
      response.status === 401 &&
      !options.skipAuthRefresh &&
      !isAuthBypassPath(normalized) &&
      !hasRefreshed
    ) {
      hasRefreshed = true;
      const newToken = await refreshAccessTokenSingleFlight();
      if (newToken) {
        attempt -= 1;
        continue;
      }
    }

    if (!response.ok) {
      const apiErr = await parseErrorResponse(response, requestId, traceparent);
      const retryDelayMs = shouldRetryErrorResponse(
        apiErr,
        attempt,
        maxRetries,
        method,
        options.idempotencyKey
      );
      if (retryDelayMs !== null) {
        await sleep(retryDelayMs);
        continue;
      }
      throw apiErr;
    }

    const json = (await response.json()) as EnvelopePayload<T>;
    return {
      data: (json.data !== undefined ? json.data : json) as T,
      meta: json.meta as TMeta | undefined,
    };
  }

  throw new ApiError({
    message: 'Permintaan gagal setelah batas percobaan ulang.',
    statusCode: 503,
    code: 'RETRY_EXHAUSTED',
  });
}

export const apiClient = {
  async get<T>(endpoint: string, options?: ApiRequestOptions): Promise<T> {
    const res = await requestEnvelope<T>(endpoint, { ...options, method: 'GET' });
    return res.data;
  },
  async post<T>(
    endpoint: string,
    body?: unknown,
    options?: ApiRequestOptions
  ): Promise<T> {
    const res = await requestEnvelope<T>(endpoint, { ...options, method: 'POST', body });
    return res.data;
  },
  async put<T>(
    endpoint: string,
    body?: unknown,
    options?: ApiRequestOptions
  ): Promise<T> {
    const res = await requestEnvelope<T>(endpoint, { ...options, method: 'PUT', body });
    return res.data;
  },
  async patch<T>(
    endpoint: string,
    body?: unknown,
    options?: ApiRequestOptions
  ): Promise<T> {
    const res = await requestEnvelope<T>(endpoint, { ...options, method: 'PATCH', body });
    return res.data;
  },
  async delete<T>(endpoint: string, options?: ApiRequestOptions): Promise<T> {
    const res = await requestEnvelope<T>(endpoint, { ...options, method: 'DELETE' });
    return res.data;
  },
  async getPaginated<T>(
    endpoint: string,
    options?: ApiRequestOptions
  ): Promise<PaginatedResult<T>> {
    const res = await requestEnvelope<T[], PaginationMeta>(endpoint, {
      ...options,
      method: 'GET',
    });
    return {
      data: Array.isArray(res.data) ? res.data : [],
      meta: res.meta ?? DEFAULT_PAGINATION_META,
    };
  },
  async getCursor<T>(
    endpoint: string,
    options?: ApiRequestOptions
  ): Promise<CursorResult<T>> {
    const res = await requestEnvelope<T[], CursorMeta>(endpoint, {
      ...options,
      method: 'GET',
    });
    return {
      data: Array.isArray(res.data) ? res.data : [],
      meta: res.meta ?? DEFAULT_CURSOR_META,
    };
  },
};
