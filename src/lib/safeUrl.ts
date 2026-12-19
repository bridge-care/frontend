const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const UPLOAD_PATH_PATTERN =
  /^\/api\/v1\/uploads\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ALLOWED_MIDTRANS_HOSTS = new Set(['app.midtrans.com', 'app.sandbox.midtrans.com']);

export function isValidUuid(value: string): boolean {
  return UUID_PATTERN.test(value.trim());
}

export function isSafeUploadPath(url?: string | null): boolean {
  if (!url) return false;
  const trimmed = url.trim();
  if (trimmed.includes('..') || trimmed.includes('//') || trimmed.includes('\\')) {
    return false;
  }
  return UPLOAD_PATH_PATTERN.test(trimmed);
}

export function isSafeMidtransRedirectUrl(url?: string | null): boolean {
  if (!url) return false;
  try {
    const parsed = new URL(url.trim());
    return parsed.protocol === 'https:' && ALLOWED_MIDTRANS_HOSTS.has(parsed.hostname);
  } catch {
    return false;
  }
}

export function isSafeRelativeRedirectPath(path?: string | null): boolean {
  if (!path) return false;
  return path.startsWith('/') && !path.startsWith('//') && !path.includes('\\');
}
