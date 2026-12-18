import { DateTime } from 'luxon';

export const IST_ZONE = 'Asia/Kolkata';

export function formatInr(amount) {
  if (amount === null || amount === undefined || Number.isNaN(Number(amount))) {
    return '₹0';
  }
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Number(amount));
}

export function formatIstDateTime(isoString, fmt = 'dd LLL yyyy, hh:mm a') {
  if (!isoString) return '—';
  return DateTime.fromISO(String(isoString), { zone: 'utc' })
    .setZone(IST_ZONE)
    .toFormat(fmt);
}

export function formatIstDate(isoString) {
  return formatIstDateTime(isoString, 'dd LLL yyyy');
}

export function toIstInputValue(dateObj) {
  const dt = dateObj
    ? DateTime.fromJSDate(dateObj, { zone: IST_ZONE })
    : DateTime.now().setZone(IST_ZONE);
  return dt.toFormat("yyyy-MM-dd'T'HH:mm");
}

export function formatRelativeIst(isoString) {
  if (!isoString) return '';
  return DateTime.fromISO(String(isoString), { zone: 'utc' })
    .setZone(IST_ZONE)
    .toRelative();
}

export const CONDITION_LABELS = {
  NEW: 'Brand New',
  LIKE_NEW: 'Like New',
  GOOD: 'Good',
  FAIR: 'Fair',
  USED: 'Used',
};

export const BHOPAL_AREAS = [
  'Arera Colony',
  'MP Nagar',
  'Kolar Road',
  'Shahpura',
  'New Market',
  'BHEL / Govindpura',
  'Indrapuri',
  'Hoshangabad Road',
  'Kohefiza',
  'Idgah Hills',
  'Bairagarh',
  'Ayodhya Nagar',
  'MANIT / Mata Mandir',
];

