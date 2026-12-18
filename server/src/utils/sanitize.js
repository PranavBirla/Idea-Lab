/**
 * Strips leading '$' or '.' keys recursively to protect against NoSQL operator injection.
 */
export function sanitizeNoSql(input) {
  if (Array.isArray(input)) {
    return input.map(sanitizeNoSql);
  }
  if (input && typeof input === 'object' && !(input instanceof Date)) {
    const clean = {};
    for (const [key, val] of Object.entries(input)) {
      if (key.startsWith('$') || key.includes('.')) {
        continue;
      }
      clean[key] = sanitizeNoSql(val);
    }
    return clean;
  }
  if (typeof input === 'string') {
    return input.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim();
  }
  return input;
}

export function escapeRegex(text = '') {
  return String(text).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

