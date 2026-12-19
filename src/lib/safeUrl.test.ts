import { describe, expect, it } from 'vitest';
import {
  isSafeMidtransRedirectUrl,
  isSafeRelativeRedirectPath,
  isSafeUploadPath,
  isValidUuid,
} from './safeUrl';

describe('safeUrl helpers', () => {
  it('memvalidasi format UUID secara ketat', () => {
    expect(isValidUuid('11111111-1111-4111-8111-111111111111')).toBe(true);
    expect(isValidUuid('../admin')).toBe(false);
    expect(isValidUuid('not-a-uuid')).toBe(false);
  });

  it('hanya mengizinkan jalur unggahan UUID terproteksi', () => {
    expect(isSafeUploadPath('/api/v1/uploads/11111111-1111-4111-8111-111111111111')).toBe(
      true
    );
    expect(isSafeUploadPath('/uploads/str.pdf')).toBe(false);
    expect(
      isSafeUploadPath('/api/v1/uploads/../11111111-1111-4111-8111-111111111111')
    ).toBe(false);
    expect(isSafeUploadPath('https://evil.example/a.png')).toBe(false);
    expect(isSafeUploadPath('javascript:alert(1)')).toBe(false);
  });

  it('membatasi redirect dan skrip Midtrans ke host HTTPS resmi', () => {
    expect(isSafeMidtransRedirectUrl('https://app.sandbox.midtrans.com/snap/v2/vt')).toBe(
      true
    );
    expect(isSafeMidtransRedirectUrl('https://app.midtrans.com/snap/snap.js')).toBe(true);
    expect(
      isSafeMidtransRedirectUrl('http://app.sandbox.midtrans.com/snap/snap.js')
    ).toBe(false);
    expect(isSafeMidtransRedirectUrl('https://evil.example/snap.js')).toBe(false);
    expect(isSafeMidtransRedirectUrl('not-a-valid-url')).toBe(false);
    expect(isSafeMidtransRedirectUrl('')).toBe(false);
  });

  it('menolak redirect relatif ganda atau protokol eksternal', () => {
    expect(isSafeRelativeRedirectPath('/booking')).toBe(true);
    expect(isSafeRelativeRedirectPath('//evil.example')).toBe(false);
    expect(isSafeRelativeRedirectPath('https://evil.example')).toBe(false);
    expect(isSafeRelativeRedirectPath('/\\evil')).toBe(false);
    expect(isSafeRelativeRedirectPath(null)).toBe(false);
  });
});
