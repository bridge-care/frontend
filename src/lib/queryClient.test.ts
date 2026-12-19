import { describe, expect, it } from 'vitest';
import { ApiError } from './apiClient';
import { queryClient } from './queryClient';

describe('queryClient defaults', () => {
  it('menonaktifkan retry untuk galat 4xx non-retryable dan mengizinkan retry 5xx', () => {
    const retry = queryClient.getDefaultOptions().queries?.retry;
    expect(typeof retry).toBe('function');
    if (typeof retry === 'function') {
      expect(
        retry(0, new ApiError({ statusCode: 409, code: 'CONFLICT', message: 'Bentrok' }))
      ).toBe(false);
      expect(
        retry(
          0,
          new ApiError({ statusCode: 422, code: 'VALIDATION', message: 'Tidak valid' })
        )
      ).toBe(false);
      expect(
        retry(0, new ApiError({ statusCode: 503, code: 'UNAVAILABLE', message: 'Sibuk' }))
      ).toBe(true);
      expect(
        retry(2, new ApiError({ statusCode: 503, code: 'UNAVAILABLE', message: 'Sibuk' }))
      ).toBe(false);
      expect(retry(0, new Error('Jaringan putus'))).toBe(true);
    }
  });

  it('menghormati retryAfterSeconds pada retryDelay dengan batas maksimum', () => {
    const retryDelay = queryClient.getDefaultOptions().queries?.retryDelay;
    expect(typeof retryDelay).toBe('function');
    if (typeof retryDelay === 'function') {
      expect(
        retryDelay(
          0,
          new ApiError({
            statusCode: 429,
            code: 'TOO_MANY',
            message: 'Tunggu',
            retryAfterSeconds: 4,
          })
        )
      ).toBe(4000);
      expect(
        retryDelay(
          0,
          new ApiError({
            statusCode: 429,
            code: 'TOO_MANY',
            message: 'Tunggu',
            retryAfterSeconds: 120,
          })
        )
      ).toBe(30000);
      expect(retryDelay(1, new Error('Lain'))).toBe(2000);
    }
  });
});
