import { useCallback, useRef } from 'react';
import { generateRequestId } from './correlation';

export function stableSerialize(value: unknown): string {
  if (value === null || value === undefined) {
    return String(value);
  }
  if (value instanceof Date) {
    return value.toISOString();
  }
  if (Array.isArray(value)) {
    return `[${value.map((item) => stableSerialize(item)).join(',')}]`;
  }
  if (typeof value === 'object') {
    const entries = Object.entries(value as Record<string, unknown>)
      .filter(([, v]) => v !== undefined)
      .sort(([a], [b]) => a.localeCompare(b));
    return `{${entries
      .map(([k, v]) => `${JSON.stringify(k)}:${stableSerialize(v)}`)
      .join(',')}}`;
  }
  return JSON.stringify(value);
}

export interface IdempotencyManager {
  getKeyForPayload: (payload: unknown) => string;
  clear: () => void;
}

export function createIdempotencyManager(): IdempotencyManager {
  let activeFingerprint: string | null = null;
  let activeKey: string | null = null;

  return {
    getKeyForPayload(payload: unknown): string {
      const fingerprint = stableSerialize(payload);
      if (activeFingerprint === fingerprint && activeKey) {
        return activeKey;
      }
      activeFingerprint = fingerprint;
      activeKey = generateRequestId();
      return activeKey;
    },
    clear(): void {
      activeFingerprint = null;
      activeKey = null;
    },
  };
}

export function useIdempotentMutation<TPayload, TResult>(
  executor: (payload: TPayload, idempotencyKey: string) => Promise<TResult>
) {
  const managerRef = useRef<IdempotencyManager | null>(null);

  const execute = useCallback(
    async (payload: TPayload): Promise<TResult> => {
      if (!managerRef.current) {
        managerRef.current = createIdempotencyManager();
      }
      const key = managerRef.current.getKeyForPayload(payload);
      const result = await executor(payload, key);
      managerRef.current.clear();
      return result;
    },
    [executor]
  );

  const resetKey = useCallback(() => {
    managerRef.current?.clear();
  }, []);

  return { execute, resetKey };
}
