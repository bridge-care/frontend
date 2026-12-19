import type { ApiErrorEnvelope, CursorMeta, PaginationMeta } from '@/types';

export interface EnvelopePayload<T> {
  success?: boolean;
  data?: T;
  meta?: Record<string, unknown>;
}

export interface MeEndpointPayload {
  id: string;
  email: string;
  full_name: string;
  role: string;
  provider?: {
    id: string;
    is_verified: boolean;
  } | null;
}

export const DEFAULT_PAGINATION_META: PaginationMeta = {
  page: 1,
  limit: 20,
  total_records: 0,
  total_pages: 0,
  timestamp: '',
  request_id: '',
};

export const DEFAULT_CURSOR_META: CursorMeta = {
  limit: 20,
  next_cursor: '',
  has_more: false,
  timestamp: '',
  request_id: '',
};

export interface ApiRequestOptions extends Omit<RequestInit, 'body'> {
  body?: unknown;
  idempotencyKey?: string;
  skipAuthRefresh?: boolean;
  maxRetries?: number;
}

export class ApiError extends Error {
  statusCode: number;
  code: string;
  details?: unknown;
  requestId?: string;
  traceparent?: string;
  retryAfterSeconds?: number;

  constructor(params: {
    message: string;
    statusCode: number;
    code?: string;
    details?: unknown;
    requestId?: string;
    traceparent?: string;
    retryAfterSeconds?: number;
  }) {
    super(params.message);
    this.name = 'ApiError';
    this.statusCode = params.statusCode;
    this.code = params.code || `HTTP_${params.statusCode}`;
    this.details = params.details;
    this.requestId = params.requestId;
    this.traceparent = params.traceparent;
    this.retryAfterSeconds = params.retryAfterSeconds;
  }
}

export function normalizeEndpoint(endpoint: string): string {
  let normalized = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  if (normalized.startsWith('/api/')) {
    normalized = normalized.slice(4);
  }
  return normalized;
}

export function isAuthBypassPath(normalizedEndpoint: string): boolean {
  return (
    normalizedEndpoint === '/v1/auth/login' ||
    normalizedEndpoint === '/v1/auth/refresh' ||
    normalizedEndpoint === '/v1/auth/logout' ||
    normalizedEndpoint.startsWith('/v1/auth/register/')
  );
}

export function parseRetryAfterSeconds(rawHeader: string | null): number | undefined {
  if (!rawHeader) return undefined;
  const trimmed = rawHeader.trim();
  const numeric = Number(trimmed);
  if (Number.isFinite(numeric) && numeric >= 0) {
    return Math.ceil(numeric);
  }
  const parsedDate = Date.parse(trimmed);
  if (!Number.isNaN(parsedDate)) {
    const diffSeconds = Math.ceil((parsedDate - Date.now()) / 1000);
    return diffSeconds > 0 ? diffSeconds : 0;
  }
  return undefined;
}

export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function buildHeaders(
  options: ApiRequestOptions,
  requestId: string,
  traceparent: string,
  accessToken: string | null
): Record<string, string> {
  const headers: Record<string, string> = {
    ...(options.headers as Record<string, string> | undefined),
  };
  if (!(options.body instanceof FormData) && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }
  if (!headers['X-Request-ID']) {
    headers['X-Request-ID'] = requestId;
  }
  if (!headers.traceparent) {
    headers.traceparent = traceparent;
  }
  if (options.idempotencyKey && !headers['Idempotency-Key']) {
    headers['Idempotency-Key'] = options.idempotencyKey;
  }
  if (accessToken && !headers.Authorization) {
    headers.Authorization = `Bearer ${accessToken}`;
  }
  return headers;
}

export function serializeBody(body: unknown): BodyInit | undefined {
  if (body === undefined || body === null) {
    return undefined;
  }
  if (
    body instanceof FormData ||
    typeof body === 'string' ||
    body instanceof URLSearchParams ||
    body instanceof Blob
  ) {
    return body;
  }
  return JSON.stringify(body);
}

export async function parseErrorResponse(
  response: Response,
  fallbackRequestId: string,
  traceparent: string
): Promise<ApiError> {
  const rawBody = (await response.json().catch(() => null)) as
    (Partial<ApiErrorEnvelope> & { message?: string }) | null;
  const headerReqId = response.headers.get('X-Request-ID') || undefined;
  const metaReqId = rawBody?.meta?.request_id;
  const message =
    rawBody?.error?.message ||
    rawBody?.message ||
    `Request failed with status ${response.status}`;

  return new ApiError({
    message,
    statusCode: response.status,
    code: rawBody?.error?.code || `HTTP_${response.status}`,
    details: rawBody?.error?.details,
    requestId: metaReqId || headerReqId || fallbackRequestId,
    traceparent,
    retryAfterSeconds: parseRetryAfterSeconds(response.headers.get('Retry-After')),
  });
}

export function canRetryOperation(method: string, idempotencyKey?: string): boolean {
  const upper = method.toUpperCase();
  if (upper === 'GET' || upper === 'HEAD' || upper === 'OPTIONS') {
    return true;
  }
  return Boolean(idempotencyKey);
}

export function shouldRetryErrorResponse(
  apiErr: ApiError,
  attempt: number,
  maxRetries: number,
  method: string,
  idempotencyKey?: string
): number | null {
  if (attempt >= maxRetries || !canRetryOperation(method, idempotencyKey)) {
    return null;
  }
  if (apiErr.statusCode === 429) {
    const waitSec = apiErr.retryAfterSeconds;
    if (waitSec !== undefined && waitSec <= 5) {
      return Math.max(waitSec, 0.2) * 1000;
    }
    return null;
  }
  if (apiErr.statusCode === 503 || apiErr.statusCode === 504) {
    return 350 * (attempt + 1);
  }
  return null;
}
