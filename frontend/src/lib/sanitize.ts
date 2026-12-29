/**
 * Client-side input sanitization & validation helpers.
 * Mirrors backend serializer rules so untrusted text never reaches the API/DB unchecked.
 */

const CONTROL_CHARS_RE = /[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g;
const SCRIPT_STYLE_RE = /<(script|style)[^>]*>[\s\S]*?<\/\1>/gi;
const HTML_TAG_RE = /<[^>]+>/g;

export function sanitizePlainText(
  value: string,
  maxLength = 500,
  allowNewlines = false
): string {
  if (typeof value !== 'string') return '';
  let cleaned = value
    .replace(CONTROL_CHARS_RE, '')
    .replace(SCRIPT_STYLE_RE, '')
    .replace(HTML_TAG_RE, '');

  if (allowNewlines) {
    cleaned = cleaned
      .replace(/\r\n/g, '\n')
      .replace(/[^\S\n]+/g, ' ')
      .replace(/\n{3,}/g, '\n\n');
  } else {
    cleaned = cleaned.replace(/\s+/g, ' ');
  }

  return cleaned.trim().slice(0, maxLength);
}

export function sanitizePhoneInput(value: string): string {
  if (typeof value !== 'string') return '';
  return value.replace(/[^0-9+\-\s]/g, '').trim().slice(0, 20);
}

export function isValidPakPhone(value: string): boolean {
  const compact = value.replace(/[\s-]/g, '');
  return /^((\+92)|(0092)|(0))?3[0-9]{9}$/.test(compact);
}

export function isValidPersonName(value: string): boolean {
  const cleaned = sanitizePlainText(value, 100, false);
  if (cleaned.length < 3) return false;
  return /^[A-Za-z][A-Za-z\s.'-]{1,98}[A-Za-z.]$/.test(cleaned);
}

export function sanitizeSearchQuery(value: string): string {
  return sanitizePlainText(value, 80, false).replace(/[<>"'`\\;]/g, '');
}
