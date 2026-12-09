export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export const CAMBODIA_OR_INTL_PHONE_REGEX = /^(?:(?:\+?855|0)[1-9]\d{7,8}|\+[1-9]\d{6,14})$/;

export function normalizePhone(value = '') {
  return String(value).replace(/[\s\-().]/g, '').trim();
}

export function isValidEmail(value = '') {
  return EMAIL_REGEX.test(String(value).trim());
}

export function isValidPhone(value = '') {
  return CAMBODIA_OR_INTL_PHONE_REGEX.test(normalizePhone(value));
}
