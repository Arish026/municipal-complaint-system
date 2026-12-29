/**
 * Client-side input sanitization, auto-formatting & validation helpers.
 * Mirrors backend serializer rules while keeping UX effortless for residents.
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

/**
 * Automatically formats Pakistani mobile numbers into `03XX-XXXXXXX`.
 * - Converts `+92` or `0092` or leading `92` prefixes to `0`
 * - Auto-prefixes `0` when the user starts typing `3...`
 * - Auto-inserts the dash after the 4th digit (03XX-)
 */
export function formatPakPhoneInput(value: string): string {
  if (typeof value !== 'string') return '';
  let digits = value.replace(/\D/g, '');
  if (!digits) return '';

  // Normalize country prefixes
  if (digits.startsWith('0092')) {
    digits = '0' + digits.slice(4);
  } else if (digits.startsWith('92') && digits.length >= 3 && digits[2] === '3') {
    digits = '0' + digits.slice(2);
  } else if (digits.startsWith('3')) {
    digits = '0' + digits;
  }

  digits = digits.slice(0, 11);

  if (digits.length > 4) {
    return `${digits.slice(0, 4)}-${digits.slice(4)}`;
  }
  return digits;
}

/**
 * Gently formats a resident's name on blur (trims extra spaces & capitalizes words).
 */
export function normalizePersonName(value: string): string {
  const cleaned = sanitizePlainText(value, 100, false);
  if (!cleaned) return '';
  return cleaned
    .split(' ')
    .map((part) => (part.length > 0 ? part[0].toUpperCase() + part.slice(1) : ''))
    .join(' ');
}

/**
 * Auto-formats ticket IDs or phone numbers entered in the tracker search box.
 */
export function formatTicketOrPhoneQuery(value: string): string {
  if (typeof value !== 'string') return '';
  const trimmed = value.replace(/[<>"'`\\;]/g, '').slice(0, 40);
  // If user enters a mobile number (03... or 3... with 7+ digits), auto-format with dash
  const digitsOnly = trimmed.replace(/[\s-]/g, '');
  if (/^((\+?92)|(0092)|0)?3\d{4,}$/.test(digitsOnly)) {
    return formatPakPhoneInput(trimmed);
  }
  return trimmed;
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
