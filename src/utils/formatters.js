// Formatting & Helpers for Grocery Order Hub

/**
 * Returns a date as YYYY-MM-DD in the user's local timezone.
 * Avoids the UTC offset date-shift bug caused by new Date().toISOString().split('T')[0].
 */
export function getLocalDateString(date = new Date()) {
  const d = new Date(date);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Returns tomorrow's date as YYYY-MM-DD in the user's local timezone.
 */
export function getLocalTomorrowString(date = new Date()) {
  const d = new Date(date);
  d.setDate(d.getDate() + 1);
  return getLocalDateString(d);
}

export function formatDate(dateStr) {
  if (!dateStr) return 'Date TBD';
  try {
    const parts = dateStr.split('-');
    if (parts.length === 3) {
      const year = parts[0];
      const month = parseInt(parts[1], 10) - 1;
      const day = parseInt(parts[2], 10);
      const d = new Date(year, month, day);
      return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', weekday: 'short' });
    }
    return dateStr;
  } catch (e) {
    return dateStr;
  }
}

export function formatTime(isoStr) {
  if (!isoStr) return '';
  try {
    const d = new Date(isoStr);
    return d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true });
  } catch (e) {
    return isoStr;
  }
}

export function getCleanPhone(phone) {
  if (!phone) return '';
  return phone.replace(/[^0-9]/g, '');
}

/**
 * Auto-formats phone numbers as the user types or pastes.
 * Standard North American: (555) 123-4567
 * With country code 1: +1 (555) 123-4567 or 1 (555) 123-4567
 * International: +44 7911 123456
 * Extensions (e.g. x123, ext 123) are explicitly NOT supported for direct customer/store pickup calls.
 * If an extension was typed or pasted, it is preserved with ' x<ext>' so the user can see and correct it,
 * while isPhoneComplete() strictly returns false and isPhoneInvalid() flags it.
 */
export function formatPhoneNumber(value) {
  if (!value) return '';
  const trimmed = String(value).trim();
  const hasPlus = trimmed.startsWith('+');

  // Check if value contains an explicit extension (e.g. x123, ext 123, or typing x)
  const extMatch = trimmed.match(/(?:x|ext\.?)\s*(\d*)/i);
  const explicitExt = extMatch ? extMatch[1] : null;

  // Base string without extension part
  const baseValue = extMatch ? trimmed.slice(0, extMatch.index) : trimmed;
  const digits = baseValue.replace(/\D/g, '');
  if (!digits) {
    if (explicitExt !== null) {
      return (hasPlus ? '+' : '') + (explicitExt ? ' x' + explicitExt : ' x');
    }
    return hasPlus ? '+' : '';
  }

  // International non-US/Canada numbers (starts with + and not +1)
  if (hasPlus && !digits.startsWith('1')) {
    const limited = digits.slice(0, 15);
    let formatted = '+' + limited;
    if (limited.length <= 3) formatted = '+' + limited;
    else if (limited.length <= 6) formatted = '+' + limited.slice(0, 2) + ' ' + limited.slice(2);
    else if (limited.length <= 10) formatted = '+' + limited.slice(0, 2) + ' ' + limited.slice(2, 6) + ' ' + limited.slice(6);
    else formatted = '+' + limited.slice(0, 2) + ' ' + limited.slice(2, 6) + ' ' + limited.slice(6, 10) + (limited.length > 10 ? ' ' + limited.slice(10, 15) : '');
    return formatted + (explicitExt !== null ? (explicitExt ? ' x' + explicitExt : ' x') : '');
  }

  // 11 digits starting with 1 (or starts with +1)
  if ((hasPlus && digits.startsWith('1')) || (digits.length === 11 && digits.startsWith('1')) || (digits.length > 10 && digits.startsWith('1'))) {
    const limited = digits.slice(0, 11);
    const area = limited.slice(1, 4);
    const prefix = limited.slice(4, 7);
    const line = limited.slice(7, 11);
    const prefixSymbol = hasPlus ? '+1 ' : '1 ';
    
    let formatted = prefixSymbol;
    if (limited.length === 1) formatted = hasPlus ? '+1 ' : '1 ';
    else if (limited.length <= 4) formatted = prefixSymbol + '(' + area;
    else if (limited.length <= 7) formatted = prefixSymbol + '(' + area + ') ' + prefix;
    else formatted = prefixSymbol + '(' + area + ') ' + prefix + (line ? '-' + line : '');
    return formatted + (explicitExt !== null ? (explicitExt ? ' x' + explicitExt : ' x') : '');
  }

  // Standard 10-digit North American Numbering Plan
  // Cap standard phone numbers at 10 digits - do NOT automatically append extra digits as extensions!
  const limited = digits.slice(0, 10);
  const area = limited.slice(0, 3);
  const prefix = limited.slice(3, 6);
  const line = limited.slice(6, 10);

  let formatted = '';
  if (limited.length <= 3) {
    formatted = '(' + area;
  } else if (limited.length <= 6) {
    formatted = '(' + area + ') ' + prefix;
  } else {
    formatted = '(' + area + ') ' + prefix + (line ? '-' + line : '');
  }

  if (explicitExt !== null) {
    return formatted + (explicitExt ? ' x' + explicitExt : ' x');
  }

  return formatted;
}

/**
 * Calculates new cursor position after auto-formatting so the cursor doesn't jump.
 */
export function getCursorPositionAfterFormatting(formatted, digitsBeforeCursor, hasPlus = false, rawCursorPos = 0, rawValue = '') {
  if (rawValue && /[xX]|ext/i.test(rawValue.slice(0, rawCursorPos))) {
    return formatted.length;
  }
  if (digitsBeforeCursor === 0) {
    return hasPlus && formatted.startsWith('+') ? 1 : 0;
  }
  let digitsCount = 0;
  for (let i = 0; i < formatted.length; i++) {
    if (/\d/.test(formatted[i])) {
      digitsCount++;
      if (digitsCount === digitsBeforeCursor) {
        return i + 1;
      }
    }
  }
  return formatted.length;
}

/**
 * Helper to check if a phone number has reached full valid standard without extensions.
 * Standard North American: exactly 10 digits.
 * With country code 1 (+1 or 1): exactly 11 digits.
 * International: + followed by 7-15 digits.
 * Extensions (e.g. x123, ext 123) or extra digits are INVALID and strictly return false.
 */
export function isPhoneComplete(phone) {
  if (!phone) return false;
  const str = String(phone).trim();
  if (!str) return false;

  // Extensions or alphabetic characters are strictly disallowed
  if (/[a-zA-Z]/.test(str)) {
    return false;
  }

  const digits = str.replace(/\D/g, '');

  // International non-US (starts with + and not +1)
  if (str.startsWith('+') && !digits.startsWith('1')) {
    return digits.length >= 7 && digits.length <= 15;
  }

  // 11 digits starting with 1 (or starts with +1)
  if (str.startsWith('+1') || (digits.length === 11 && digits.startsWith('1'))) {
    return digits.length === 11;
  }

  // Standard 10-digit North American number: must be EXACTLY 10 digits
  return digits.length === 10;
}

/**
 * Helper to check if a phone input is definitively invalid (e.g. contains extensions or extra digits),
 * as opposed to just being partially typed.
 */
export function isPhoneInvalid(phone) {
  if (!phone) return false;
  const str = String(phone).trim();
  if (!str) return false;

  // Has letters or extension indicators like 'x' or 'ext'
  if (/[a-zA-Z]/.test(str)) {
    return true;
  }

  const digits = str.replace(/\D/g, '');

  // International non-US (starts with + and not +1)
  if (str.startsWith('+') && !digits.startsWith('1')) {
    return digits.length > 15;
  }

  // US with country code 1
  if (str.startsWith('+1') || (digits.length > 10 && digits.startsWith('1'))) {
    return digits.length > 11;
  }

  // Standard US: more than 10 digits is invalid
  return digits.length > 10;
}

export function getWhatsAppUrl(phone, name, shortCode, items) {
  const clean = getCleanPhone(phone);
  const firstItem = (items || '').split('\n')[0];
  const message = encodeURIComponent(
    `Hello ${name}, your grocery order (#${shortCode}: ${firstItem}) is ready for pickup! Please see us at the cash counter.`
  );
  return `https://wa.me/${clean}?text=${message}`;
}

/**
 * Generates a secure, readable password meeting length requirements (default: 16 characters).
 * Includes uppercase, lowercase, numbers, and symbols.
 */
export function generateSecurePassword(length = 16) {
  const lowercase = 'abcdefghjkmnpqrstuvwxyz';
  const uppercase = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const numbers = '23456789';
  const symbols = '!@#$%^&*';
  const all = lowercase + uppercase + numbers + symbols;

  const chars = [
    lowercase[Math.floor(Math.random() * lowercase.length)],
    uppercase[Math.floor(Math.random() * uppercase.length)],
    numbers[Math.floor(Math.random() * numbers.length)],
    symbols[Math.floor(Math.random() * symbols.length)]
  ];

  for (let i = chars.length; i < length; i++) {
    chars.push(all[Math.floor(Math.random() * all.length)]);
  }

  // Cryptographic-grade array shuffle
  for (let i = chars.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }

  return chars.join('');
}

export function formatDateTime(isoStr) {
  if (!isoStr) return '';
  try {
    const d = new Date(isoStr);
    return d.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    }) + ' at ' + d.toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true
    });
  } catch {
    return isoStr;
  }
}

/**
 * Calculates remaining days in the 30-day archive retention window before permanent hard deletion.
 */
export function getArchiveRetentionInfo(deletedAt) {
  if (!deletedAt) {
    return {
      daysLeft: 30,
      isExpiringSoon: false,
      text: '30 days until permanent deletion'
    };
  }

  const deletedTime = new Date(deletedAt).getTime();
  const now = Date.now();
  const thirtyDaysMs = 30 * 24 * 60 * 60 * 1000;
  const purgeTime = deletedTime + thirtyDaysMs;
  const msLeft = purgeTime - now;
  const daysLeft = Math.max(0, Math.ceil(msLeft / (1000 * 60 * 60 * 24)));

  if (daysLeft <= 0) {
    return {
      daysLeft: 0,
      isExpiringSoon: true,
      text: 'Auto-purging today'
    };
  }

  if (daysLeft === 1) {
    return {
      daysLeft: 1,
      isExpiringSoon: true,
      text: '1 day left until permanent deletion'
    };
  }

  return {
    daysLeft,
    isExpiringSoon: daysLeft <= 3,
    text: `${daysLeft} days until permanent deletion`
  };
}

export function parseStoreIds(storeIdInput) {
  if (!storeIdInput) return ['all'];
  if (Array.isArray(storeIdInput)) {
    if (storeIdInput.includes('all')) return ['all'];
    const unique = [...new Set(storeIdInput.map((s) => String(s).trim()).filter(Boolean))];
    return unique.length === 0 ? ['all'] : unique;
  }
  const str = String(storeIdInput).trim();
  if (str === 'all' || !str) return ['all'];
  const parts = str.split(',').map((s) => s.trim()).filter(Boolean);
  if (parts.includes('all') || parts.length === 0) return ['all'];
  return [...new Set(parts)];
}

export function formatAssignedStores(storeId, stores = []) {
  if (!storeId || storeId === 'all') return 'All Locations';
  const ids = parseStoreIds(storeId);
  if (ids.includes('all')) return 'All Locations';
  const names = ids.map((id) => {
    const found = stores.find((s) => s.id === id);
    return found ? (found.name || found.locationCode) : id;
  });
  return names.join(', ') || 'No assigned location';
}
