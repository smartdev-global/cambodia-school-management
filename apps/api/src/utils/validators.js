export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export const CAMBODIA_OR_INTL_PHONE_REGEX = /^(?:(?:\+?855|0)[1-9]\d{7,8}|\+[1-9]\d{6,14})$/;
export const STRONG_PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,128}$/;

export function normalizePhone(value = '') {
  return String(value).replace(/[\s\-().]/g, '').trim();
}

export function isValidEmail(value = '') {
  const s = String(value).trim();
  return EMAIL_REGEX.test(s);
}

export function isValidPhone(value = '') {
  const normalized = normalizePhone(value);
  return CAMBODIA_OR_INTL_PHONE_REGEX.test(normalized);
}

export function isStrongPassword(value = '') {
  return STRONG_PASSWORD_REGEX.test(String(value));
}

export function escapeRegex(value = '') {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
