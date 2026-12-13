export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
// Cambodian phone: 0[1-9] + 7-8 digits (9-10 digits total), OR +855[1-9] + 7-8 digits (12-13 chars)
export const CAMBODIA_PHONE_REGEX = /^(?:0|\+?855)[1-9]\d{7,8}$/;
export const CAMBODIA_OR_INTL_PHONE_REGEX = /^(?:(?:\+?855|0)[1-9]\d{7,8}|\+[1-9]\d{6,14})$/;

export function normalizePhone(value = '') {
  return String(value).replace(/[\s\-().]/g, '').trim();
}

/**
 * Keep only digits (and optional leading +), strictly capped at Cambodian max length:
 * - Local (0...): max 10 digits (e.g. 0123456789)
 * - International (+855...): max 12 chars (e.g. +85512345678 or +855123456789 = 13 chars)
 */
export function sanitizeCambodiaPhone(value = '') {
  const raw = String(value || '');
  const hasPlus = raw.trim().startsWith('+');
  const digits = raw.replace(/\D/g, '');
  if (hasPlus) return `+${digits.slice(0, 12)}`;
  return digits.slice(0, 10);
}

export function isValidEmail(value = '') {
  return EMAIL_REGEX.test(String(value).trim());
}

export function isValidCambodiaPhone(value = '') {
  return CAMBODIA_PHONE_REGEX.test(normalizePhone(value));
}

export function isValidPhone(value = '') {
  return CAMBODIA_OR_INTL_PHONE_REGEX.test(normalizePhone(value));
}
