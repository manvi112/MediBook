const NAME = /^\p{L}[\p{L}\p{M}\s.'-]*$/u;

// something@something.something, with no spaces
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const RULES = {
  name: (value) => {
    const v = value.trim();
    if (!v) return 'Full name is required';
    if (!NAME.test(v)) return 'Enter a valid name';
    // a full name needs at least two words, e.g. "Manvi Patel", not "Manvi"
    if (!/\s/.test(v)) return 'Enter your full name';
    return '';
  },
  email: (value) => {
    const v = value.trim();
    if (!v) return 'Email is required';
    if (!EMAIL.test(v)) return 'Enter a valid email address';
    return '';
  },
  phone: (value) => {
    const v = value.trim();
    if (!v) return 'Phone is required';
    if (!/^\d{10}$/.test(v)) return 'Enter a valid phone number';
    return '';
  },
  password: (value) => {
    if (!value) return 'Password is required';
    if (value.length < 8) return 'Password must be at least 8 characters';
    if (!/[A-Z]/.test(value)) return 'Password must contain a capital letter';
    if (!/[a-z]/.test(value)) return 'Password must contain a small letter';
    if (!/\d/.test(value)) return 'Password must contain a number';
    if (!/[^A-Za-z0-9\s]/.test(value)) return 'Password must contain a symbol, such as @ # $ !';
    return '';
  },
  specialization: (value) => (value.trim().length >= 2 ? '' : 'Specialization is required'),
  city: (value) => (value.trim().length >= 2 ? '' : 'City is required'),
};

export const checkFields = (form, fields) =>
  Object.fromEntries(
    fields
      .map(field => [field, RULES[field]?.(form[field] ?? '') ?? ''])
      .filter(([, message]) => message),
  );

const PASSWORD_PARTS = [
  [(v) => v.length >= 8, '8 or more characters'],
  [(v) => /[A-Z]/.test(v), 'a capital letter'],
  [(v) => /[a-z]/.test(v), 'a small letter'],
  [(v) => /\d/.test(v), 'a number'],
  [(v) => /[^A-Za-z0-9\s]/.test(v), 'a symbol'],
];

const joinList = (items) =>
  items.length <= 1 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`;

export const passwordHint = (value) => {
  if (!value) return undefined;
  const missing = PASSWORD_PARTS.filter(([ok]) => !ok(value)).map(([, label]) => label);
  return missing.length ? `Still needs ${joinList(missing)}` : undefined;
};

