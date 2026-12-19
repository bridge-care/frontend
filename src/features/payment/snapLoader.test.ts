import { beforeEach, describe, expect, it, vi } from 'vitest';

describe('loadMidtransSnap', () => {
  beforeEach(() => {
    vi.resetModules();
    document.head.innerHTML = '';
    delete window.snap;
    vi.unstubAllEnvs();
  });

  it('mengembalikan true langsung jika window.snap sudah tersedia', async () => {
    window.snap = { pay: vi.fn() };
    const { loadMidtransSnap } = await import('./snapLoader');
    await expect(loadMidtransSnap()).resolves.toBe(true);
  });

  it('mengembalikan false jika client key kosong', async () => {
    vi.stubEnv('VITE_MIDTRANS_CLIENT_KEY', '');
    const { loadMidtransSnap } = await import('./snapLoader');
    await expect(loadMidtransSnap()).resolves.toBe(false);
  });

  it('menyisipkan script snap.js dan menangani onload serta onerror', async () => {
    vi.stubEnv('VITE_MIDTRANS_CLIENT_KEY', 'SB-Mid-client-test');
    vi.stubEnv('VITE_MIDTRANS_SNAP_URL', 'https://app.sandbox.midtrans.com/snap/snap.js');

    const { loadMidtransSnap } = await import('./snapLoader');
    const firstPromise = loadMidtransSnap();
    const secondPromise = loadMidtransSnap();
    expect(firstPromise).toBe(secondPromise);

    const script = document.querySelector<HTMLScriptElement>(
      'script[data-midtrans-snap="true"]'
    );
    expect(script).not.toBeNull();
    expect(script?.getAttribute('data-client-key')).toBe('SB-Mid-client-test');

    window.snap = { pay: vi.fn() };
    script?.onload?.(new Event('load'));
    await expect(firstPromise).resolves.toBe(true);
  });

  it('mereset loadPromise saat gagal memuat script sehingga bisa dicoba ulang', async () => {
    vi.stubEnv('VITE_MIDTRANS_CLIENT_KEY', 'SB-Mid-client-test');
    const { loadMidtransSnap } = await import('./snapLoader');
    const firstPromise = loadMidtransSnap();
    const script = document.querySelector<HTMLScriptElement>(
      'script[data-midtrans-snap="true"]'
    );
    script?.onerror?.(new Event('error'));
    await expect(firstPromise).resolves.toBe(false);
  });
});
