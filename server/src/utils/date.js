import { DateTime } from 'luxon';
import { TIMEZONE } from '../config/constants.js';
import { AppError } from './AppError.js';

export function parseUtcDate(value, fieldName = 'date') {
  if (!value) {
    throw new AppError(`${fieldName} is required`, 400, 'VALIDATION_ERROR');
  }
  const dt =
    value instanceof Date
      ? DateTime.fromJSDate(value, { zone: 'utc' })
      : DateTime.fromISO(String(value), { zone: TIMEZONE }).toUTC();

  if (!dt.isValid) {
    throw new AppError(`Invalid ${fieldName}`, 400, 'VALIDATION_ERROR');
  }
  return dt.toJSDate();
}

export function formatIst(date, fmt = 'dd LLL yyyy, hh:mm a') {
  if (!date) return '';
  return DateTime.fromJSDate(new Date(date), { zone: 'utc' })
    .setZone(TIMEZONE)
    .toFormat(fmt);
}

export function diffHours(start, end) {
  const startDt = DateTime.fromJSDate(new Date(start), { zone: 'utc' });
  const endDt = DateTime.fromJSDate(new Date(end), { zone: 'utc' });
  return endDt.diff(startDt, 'hours').hours;
}

export function addHoursUtc(date, hours) {
  return DateTime.fromJSDate(new Date(date), { zone: 'utc' })
    .plus({ hours })
    .toJSDate();
}

export function intervalsOverlap(startA, endA, startB, endB) {
  return new Date(startA) < new Date(endB) && new Date(endA) > new Date(startB);
}

