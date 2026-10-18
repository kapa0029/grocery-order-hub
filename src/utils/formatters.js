// Formatting & Helpers for Grocery Order Hub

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

export function getWhatsAppUrl(phone, name, shortCode, items) {
  const clean = getCleanPhone(phone);
  const firstItem = (items || '').split('\n')[0];
  const message = encodeURIComponent(
    `Hello ${name}, your grocery order (#${shortCode}: ${firstItem}) is ready for pickup! Please see us at the cash counter.`
  );
  return `https://wa.me/${clean}?text=${message}`;
}
