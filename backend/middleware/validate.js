const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^[+]?[\d\s\-()]{7,20}$/;

function isNonEmptyString(value, minLen = 1, maxLen = 500) {
  if (typeof value !== 'string') return false;
  const trimmed = value.trim();
  return trimmed.length >= minLen && trimmed.length <= maxLen;
}

function isValidEmail(email) {
  return typeof email === 'string' && email.trim().length <= 160 && EMAIL_REGEX.test(email.trim());
}

function isValidPhone(phone) {
  if (phone === undefined || phone === null || phone === '') return true;
  return typeof phone === 'string' && PHONE_REGEX.test(phone.trim());
}

function isPositiveInt(value) {
  const num = Number(value);
  return Number.isInteger(num) && num > 0;
}

function isNonNegativeNumber(value) {
  const num = Number(value);
  return Number.isFinite(num) && num >= 0;
}

function slugify(text) {
  return String(text || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

function sanitizeImageUrl(url) {
  if (!url || typeof url !== 'string') return '';
  const trimmed = url.trim();
  if (trimmed.startsWith('images/') || trimmed.startsWith('/images/')) {
    return trimmed.startsWith('/') ? trimmed.slice(1) : trimmed;
  }
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return '';
}

module.exports = {
  isNonEmptyString,
  isValidEmail,
  isValidPhone,
  isPositiveInt,
  isNonNegativeNumber,
  slugify,
  sanitizeImageUrl,
};
