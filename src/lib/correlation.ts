function toHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

function getRandomBytes(length: number): Uint8Array {
  const bytes = new Uint8Array(length);
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    crypto.getRandomValues(bytes);
    return bytes;
  }
  for (let i = 0; i < length; i += 1) {
    bytes[i] = Math.floor(Math.random() * 256);
  }
  return bytes;
}

export function generateRequestId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  const bytes = getRandomBytes(16);
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = toHex(bytes);
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

export function generateTraceparent(): string {
  const traceBytes = getRandomBytes(16);
  const spanBytes = getRandomBytes(8);
  traceBytes[0] = traceBytes[0] || 1;
  spanBytes[0] = spanBytes[0] || 1;
  return `00-${toHex(traceBytes)}-${toHex(spanBytes)}-01`;
}

export function formatClinicalErrorMessage(error: unknown, fallback: string): string {
  if (!error || typeof error !== 'object') {
    return fallback;
  }
  const errObj = error as { message?: unknown; requestId?: unknown };
  const baseMessage =
    typeof errObj.message === 'string' && errObj.message.trim().length > 0
      ? errObj.message
      : fallback;
  if (typeof errObj.requestId === 'string' && errObj.requestId.trim().length > 0) {
    return `${baseMessage} (ID: ${errObj.requestId.slice(0, 8)})`;
  }
  return baseMessage;
}
