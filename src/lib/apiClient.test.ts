import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  apiClient,
  ApiError,
  bootstrapAuthSession,
  parseRetryAfterSeconds,
} from './apiClient';
import { useAuthStore } from '@/stores/authStore';

function jsonResponse(
  status: number,
  body: unknown,
  headers: Record<string, string> = {}
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', ...headers },
  });
}

describe('apiClient', () => {
  const fetchMock = vi.fn<typeof fetch>();

  beforeEach(() => {
    useAuthStore.getState().clearAuth();
    localStorage.clear();
    vi.stubGlobal('fetch', fetchMock);
    fetchMock.mockReset();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('injects X-Request-ID, traceparent, and Authorization from memory store', async () => {
    useAuthStore.getState().setSession(
      {
        id: 'u-1',
        email: 'pasien@bridgecare.id',
        full_name: 'Sarah Santoso',
        role: 'PATIENT',
        is_verified: true,
      },
      'memory-jwt-123'
    );

    fetchMock.mockResolvedValueOnce(
      jsonResponse(200, {
        success: true,
        data: [{ id: 'svc-1' }],
        meta: { timestamp: '2026-12-19T00:00:00Z', request_id: 'req-1' },
      })
    );

    const services = await apiClient.get<Array<{ id: string }>>('/api/v1/services');
    expect(services).toEqual([{ id: 'svc-1' }]);

    const [, init] = fetchMock.mock.calls[0];
    const headers = init?.headers as Record<string, string>;
    expect(init?.credentials).toBe('include');
    expect(headers.Authorization).toBe('Bearer memory-jwt-123');
    expect(headers['X-Request-ID']).toMatch(/^[0-9a-f-]{36}$/i);
    expect(headers.traceparent).toMatch(/^00-[0-9a-f]{32}-[0-9a-f]{16}-01$/);
    expect(localStorage.getItem('access_token')).toBeNull();
  });

  it('unwraps paginated and cursor responses with meta', async () => {
    fetchMock.mockResolvedValueOnce(
      jsonResponse(200, {
        success: true,
        data: [{ id: 'p-1' }],
        meta: {
          page: 2,
          limit: 10,
          total_records: 25,
          total_pages: 3,
          timestamp: 't',
          request_id: 'r1',
        },
      })
    );

    const paged = await apiClient.getPaginated<{ id: string }>('/api/v1/providers');
    expect(paged.data).toEqual([{ id: 'p-1' }]);
    expect(paged.meta.total_pages).toBe(3);

    fetchMock.mockResolvedValueOnce(
      jsonResponse(200, {
        success: true,
        data: [{ id: 'l-1' }],
        meta: {
          limit: 20,
          next_cursor: 'cur-2',
          has_more: true,
          timestamp: 't',
          request_id: 'r2',
        },
      })
    );

    const cursored = await apiClient.getCursor<{ id: string }>(
      '/api/v1/admin/ledger-entries'
    );
    expect(cursored.data).toEqual([{ id: 'l-1' }]);
    expect(cursored.meta.next_cursor).toBe('cur-2');
    expect(cursored.meta.has_more).toBe(true);
  });

  it('parses structured error envelope into ApiError with requestId', async () => {
    fetchMock.mockResolvedValueOnce(
      jsonResponse(409, {
        success: false,
        error: { code: 'SLOT_ALREADY_LOCKED', message: 'Slot sudah terkunci' },
        meta: { timestamp: 't', request_id: 'corr-409-xyz' },
      })
    );

    await expect(
      apiClient.post('/api/v1/bookings', { slot: 1 }, { idempotencyKey: 'idem-1' })
    ).rejects.toMatchObject({
      name: 'ApiError',
      statusCode: 409,
      code: 'SLOT_ALREADY_LOCKED',
      message: 'Slot sudah terkunci',
      requestId: 'corr-409-xyz',
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('performs single-flight silent refresh on concurrent 401 responses', async () => {
    useAuthStore.getState().setSession(
      {
        id: 'u-1',
        email: 'a@b.id',
        full_name: 'A',
        role: 'PATIENT',
        is_verified: true,
      },
      'expired-token'
    );

    let refreshCount = 0;
    fetchMock.mockImplementation(async (input, init) => {
      const url = String(input);
      const auth = (init?.headers as Record<string, string> | undefined)?.Authorization;
      if (url.endsWith('/v1/auth/refresh')) {
        refreshCount += 1;
        return jsonResponse(200, {
          success: true,
          data: { access_token: 'fresh-token', token_type: 'Bearer', expires_in: 900 },
        });
      }
      if (auth === 'Bearer expired-token') {
        return jsonResponse(401, {
          success: false,
          error: { code: 'INVALID_TOKEN', message: 'Expired' },
        });
      }
      return jsonResponse(200, {
        success: true,
        data: { ok: true, endpoint: url },
      });
    });

    const [resA, resB] = await Promise.all([
      apiClient.get<{ ok: boolean }>('/api/v1/bookings'),
      apiClient.get<{ ok: boolean }>('/api/v1/payments'),
    ]);

    expect(resA.ok).toBe(true);
    expect(resB.ok).toBe(true);
    expect(refreshCount).toBe(1);
    expect(useAuthStore.getState().accessToken).toBe('fresh-token');
  });

  it('bootstraps session via refresh cookie and /auth/me', async () => {
    fetchMock
      .mockResolvedValueOnce(
        jsonResponse(200, {
          success: true,
          data: { access_token: 'boot-token' },
        })
      )
      .mockResolvedValueOnce(
        jsonResponse(200, {
          success: true,
          data: {
            id: 'doc-1',
            email: 'doc@bridgecare.id',
            full_name: 'Dr. Handoko',
            role: 'DOCTOR',
            provider: { id: 'prov-1', is_verified: true },
          },
        })
      );

    await bootstrapAuthSession();
    const state = useAuthStore.getState();
    expect(state.isAuthenticated).toBe(true);
    expect(state.isBootstrapping).toBe(false);
    expect(state.accessToken).toBe('boot-token');
    expect(state.user?.provider_id).toBe('prov-1');
  });

  it('handles HTTP 429 Retry-After and bounded 503 retries with Idempotency-Key', async () => {
    expect(parseRetryAfterSeconds('3')).toBe(3);

    fetchMock
      .mockResolvedValueOnce(
        jsonResponse(
          429,
          { success: false, error: { code: 'RATE_LIMIT', message: 'Terlalu cepat' } },
          { 'Retry-After': '0' }
        )
      )
      .mockResolvedValueOnce(
        jsonResponse(201, {
          success: true,
          data: { booking_id: 'bk-1' },
        })
      );

    const created = await apiClient.post<{ booking_id: string }>(
      '/api/v1/bookings',
      { slot: 1 },
      { idempotencyKey: 'idem-same-key' }
    );
    expect(created.booking_id).toBe('bk-1');
    expect(fetchMock).toHaveBeenCalledTimes(2);
    const firstHeaders = fetchMock.mock.calls[0][1]?.headers as Record<string, string>;
    const secondHeaders = fetchMock.mock.calls[1][1]?.headers as Record<string, string>;
    expect(firstHeaders['Idempotency-Key']).toBe('idem-same-key');
    expect(secondHeaders['Idempotency-Key']).toBe('idem-same-key');

    fetchMock.mockResolvedValueOnce(
      jsonResponse(
        429,
        { success: false, error: { code: 'RATE_LIMIT', message: 'Tunggu sebentar' } },
        { 'Retry-After': '30' }
      )
    );

    let capturedError: unknown;
    try {
      await apiClient.get('/api/v1/services', { maxRetries: 1 });
    } catch (err) {
      capturedError = err;
    }
    expect(capturedError).toBeInstanceOf(ApiError);
    expect((capturedError as ApiError).retryAfterSeconds).toBe(30);
  });

  it('retries 503 for GET requests up to maxRetries', async () => {
    fetchMock
      .mockResolvedValueOnce(
        jsonResponse(503, {
          success: false,
          error: { code: 'UNAVAILABLE', message: 'Sibuk' },
        })
      )
      .mockResolvedValueOnce(jsonResponse(200, { success: true, data: { up: true } }));

    const res = await apiClient.get<{ up: boolean }>('/api/v1/health');
    expect(res.up).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});
