export function sanitizeString(value: unknown, maxLength = 5000): string {
  if (typeof value !== 'string') return '';
  return value
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replace(/[<>]/g, '')
    .trim()
    .slice(0, maxLength);
}

export function sanitizeHeaderValue(value: unknown, maxLength = 160): string {
  if (typeof value !== 'string') return '';
  return value
    .replace(/[\r\n\u0000-\u001F\u007F]+/g, ' ')
    .replace(/[<>]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLength);
}

/**
 * All CMS rich text fields are rendered as plain text paragraphs in React JSX (no raw HTML injection).
 * Strip HTML/XML tags and dangerous URI schemes defensively so no untrusted markup is stored.
 */
export function sanitizeRichText(value: unknown, maxLength = 25000): string {
  if (typeof value !== 'string') return '';
  let cleaned = value.replace(/\r\n/g, '\n').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '');
  // Repeatedly strip script/style/iframe blocks and remaining HTML tags until stable
  let prev = '';
  while (cleaned !== prev) {
    prev = cleaned;
    cleaned = cleaned
      .replace(/<(script|style|iframe|object|embed|svg|math)\b[^>]*>[\s\S]*?<\/\1>/gi, '')
      .replace(/<\/?[a-zA-Z][^>]*>/g, '')
      .replace(/\b(javascript|vbscript|data)\s*:/gi, '');
  }
  return cleaned.replace(/[<>]/g, '').trim().slice(0, maxLength);
}

export function parseOptionalIsoDate(value: unknown): { ok: true; iso?: string } | { ok: false; error: string } {
  if (value === undefined) return { ok: true };
  if (value === null || (typeof value === 'string' && value.trim() === '')) {
    return { ok: true };
  }
  if (typeof value !== 'string' && !(value instanceof Date) && typeof value !== 'number') {
    return { ok: false, error: 'Invalid publication date format.' };
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return { ok: false, error: 'Invalid publication date. Please provide a valid ISO date.' };
  }
  return { ok: true, iso: date.toISOString() };
}

export function validatePasswordStrength(password: string): string | null {
  if (typeof password !== 'string') return 'Password is required.';
  if (password.trim().length < 8) {
    return 'Password must be at least 8 non-space characters long.';
  }
  if (Buffer.byteLength(password, 'utf8') > 72) {
    return 'Password must be 72 bytes or fewer.';
  }
  return null;
}

const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

export function stripDangerousKeys<T>(input: T): T {
  if (Array.isArray(input)) {
    return input.map(stripDangerousKeys) as unknown as T;
  }
  if (input && typeof input === 'object') {
    const clean: Record<string, unknown> = {};
    for (const [key, val] of Object.entries(input as Record<string, unknown>)) {
      if (key.startsWith('$') || key.includes('.') || FORBIDDEN_KEYS.has(key)) continue;
      clean[key] = stripDangerousKeys(val);
    }
    return clean as T;
  }
  return input;
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim());
}

export function isValidPhone(phone: string): boolean {
  const digits = phone.replace(/[^\d]/g, '');
  return digits.length >= 10 && digits.length <= 15;
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

export function isSafeMediaOrLinkUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return true;
  if (trimmed.startsWith('/')) return !trimmed.startsWith('//') && !trimmed.includes('..');
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
