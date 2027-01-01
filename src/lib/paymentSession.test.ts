import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  clearPaymentMarkers,
  readPaymentMarker,
  writePaymentMarker,
} from './paymentSession';

describe('payment marker per account and order', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    sessionStorage.clear();
  });

  it('retains markers and removes only the matching scope', () => {
    writePaymentMarker('patient', 'order-a', { acceptedAt: 15 });
    writePaymentMarker('patient', 'order-b', { linkOpened: true });
    writePaymentMarker('other', 'order-a', { acceptedAt: 35 });
    expect(readPaymentMarker('patient', 'order-a')?.acceptedAt).toBe(15);
    expect(readPaymentMarker('patient', 'order-b')?.acceptedAt).toBeUndefined();
    writePaymentMarker('patient', 'order-a', null);
    expect(readPaymentMarker('patient', 'order-a')).toBeUndefined();
    clearPaymentMarkers('patient');
    expect(readPaymentMarker('patient', 'order-b')).toBeUndefined();
    expect(readPaymentMarker('other', 'order-a')?.acceptedAt).toBe(35);
  });

  it('handles denied storage', () => {
    const deny = () => {
      throw new Error('Storage unavailable');
    };
    vi.stubGlobal('sessionStorage', {
      getItem: deny,
      setItem: deny,
      removeItem: deny,
      get length() {
        return deny();
      },
    });
    expect(readPaymentMarker('patient', 'order-a')).toBeUndefined();
    expect(() =>
      writePaymentMarker('patient', 'order-a', { acceptedAt: 15 })
    ).not.toThrow();
    expect(() => clearPaymentMarkers('patient')).not.toThrow();
  });
});
