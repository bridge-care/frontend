import { isSafeMidtransRedirectUrl } from '@/lib/safeUrl';

export interface MidtransSnapCallbacks {
  onSuccess?: (result: unknown) => void;
  onPending?: (result: unknown) => void;
  onError?: (result: unknown) => void;
  onClose?: () => void;
}

interface MidtransSnapGlobal {
  pay: (snapToken: string, callbacks?: MidtransSnapCallbacks) => void;
}

declare global {
  interface Window {
    snap?: MidtransSnapGlobal;
  }
}

const DEFAULT_SNAP_URL = 'https://app.sandbox.midtrans.com/snap/snap.js';

let loadPromise: Promise<boolean> | null = null;

export function loadMidtransSnap(): Promise<boolean> {
  if (typeof window === 'undefined') {
    return Promise.resolve(false);
  }
  if (window.snap) {
    return Promise.resolve(true);
  }
  if (loadPromise) {
    return loadPromise;
  }

  const clientKey = import.meta.env.VITE_MIDTRANS_CLIENT_KEY?.trim() || '';
  if (!clientKey) {
    return Promise.resolve(false);
  }

  const snapUrl = import.meta.env.VITE_MIDTRANS_SNAP_URL?.trim() || DEFAULT_SNAP_URL;
  if (!isSafeMidtransRedirectUrl(snapUrl)) {
    return Promise.resolve(false);
  }

  loadPromise = new Promise((resolve) => {
    const existing = document.querySelector<HTMLScriptElement>(
      'script[data-midtrans-snap="true"]'
    );
    if (existing) {
      resolve(Boolean(window.snap));
      return;
    }

    const script = document.createElement('script');
    script.src = snapUrl;
    script.async = true;
    script.setAttribute('data-client-key', clientKey);
    script.setAttribute('data-midtrans-snap', 'true');
    script.onload = () => resolve(Boolean(window.snap));
    script.onerror = () => {
      loadPromise = null;
      resolve(false);
    };
    document.head.appendChild(script);
  });

  return loadPromise;
}
