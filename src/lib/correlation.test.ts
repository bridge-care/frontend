import { describe, expect, it } from 'vitest';
import {
  formatClinicalErrorMessage,
  generateRequestId,
  generateTraceparent,
} from './correlation';

describe('correlation utilities', () => {
  it('membangkitkan UUID X-Request-ID dan header W3C traceparent valid', () => {
    const reqId = generateRequestId();
    expect(reqId).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
    );

    const traceparent = generateTraceparent();
    expect(traceparent).toMatch(/^00-[0-9a-f]{32}-[0-9a-f]{16}-01$/);
  });

  it('memformat pesan galat klinis beserta potongan ID korelasi', () => {
    expect(formatClinicalErrorMessage(null, 'Galat umum')).toBe('Galat umum');
    expect(formatClinicalErrorMessage({ message: '   ' }, 'Galat umum')).toBe(
      'Galat umum'
    );
    expect(
      formatClinicalErrorMessage(
        { message: 'Slot sudah diambil', requestId: '12345678-abcd-ef00' },
        'Galat umum'
      )
    ).toBe('Slot sudah diambil (ID: 12345678)');
    expect(
      formatClinicalErrorMessage({ message: 'Tanpa request id' }, 'Galat umum')
    ).toBe('Tanpa request id');
  });
});
