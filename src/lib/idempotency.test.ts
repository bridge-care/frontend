import { renderHook, act } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import {
  createIdempotencyManager,
  stableSerialize,
  useIdempotentMutation,
} from './idempotency';

describe('idempotency utilities', () => {
  it('serializes objects deterministically regardless of key order', () => {
    const a = stableSerialize({ b: 2, a: { y: true, x: 'ok' } });
    const b = stableSerialize({ a: { x: 'ok', y: true }, b: 2 });
    expect(a).toBe(b);
  });

  it('keeps the same UUID for identical payload retries and generates new key on change or clear', () => {
    const manager = createIdempotencyManager();
    const key1 = manager.getKeyForPayload({ provider_id: 'p-1', slot: '09:00' });
    const key1Retry = manager.getKeyForPayload({ slot: '09:00', provider_id: 'p-1' });
    expect(key1Retry).toBe(key1);

    const key2 = manager.getKeyForPayload({ provider_id: 'p-1', slot: '10:00' });
    expect(key2).not.toBe(key1);

    manager.clear();
    const key3 = manager.getKeyForPayload({ provider_id: 'p-1', slot: '10:00' });
    expect(key3).not.toBe(key2);
  });

  it('reuses key on failed mutation retry and rotates after success', async () => {
    const sentKeys: string[] = [];
    let shouldFail = true;

    const { result } = renderHook(() =>
      useIdempotentMutation(async (_payload: { slot: string }, key: string) => {
        sentKeys.push(key);
        if (shouldFail) {
          throw new Error('Network error');
        }
        return 'ok';
      })
    );

    await expect(
      act(async () => {
        await result.current.execute({ slot: '09:00' });
      })
    ).rejects.toThrow('Network error');

    shouldFail = false;
    await act(async () => {
      await result.current.execute({ slot: '09:00' });
    });

    await act(async () => {
      await result.current.execute({ slot: '09:00' });
    });

    expect(sentKeys[0]).toBe(sentKeys[1]);
    expect(sentKeys[2]).not.toBe(sentKeys[1]);
  });
});
