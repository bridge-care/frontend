export interface PaymentMarker {
  acceptedAt?: number;
  linkOpened?: boolean;
}

const prefix = 'bridgecare:payment:';
const userPrefix = (userId: string) => `${prefix}${encodeURIComponent(userId)}:`;
const keyFor = (userId: string, orderId: string) =>
  userPrefix(userId) + encodeURIComponent(orderId);

export function readPaymentMarker(
  userId: string,
  orderId: string
): PaymentMarker | undefined {
  try {
    const raw = sessionStorage.getItem(keyFor(userId, orderId));
    if (raw) {
      const marker = JSON.parse(raw) as PaymentMarker;
      return {
        acceptedAt: Number.isFinite(marker.acceptedAt) ? marker.acceptedAt : undefined,
        linkOpened: marker.linkOpened === true,
      };
    }
  } catch {
    return undefined;
  }
}

export function writePaymentMarker(
  userId: string,
  orderId: string,
  marker: PaymentMarker | null
) {
  try {
    const key = keyFor(userId, orderId);
    if (marker) sessionStorage.setItem(key, JSON.stringify(marker));
    else sessionStorage.removeItem(key);
  } catch {
    return;
  }
}

export function clearPaymentMarkers(userId: string) {
  try {
    for (let index = sessionStorage.length - 1; index >= 0; index -= 1) {
      const key = sessionStorage.key(index);
      if (key?.startsWith(userPrefix(userId))) sessionStorage.removeItem(key);
    }
  } catch {
    return;
  }
}
