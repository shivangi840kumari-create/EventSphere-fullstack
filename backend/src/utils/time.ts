import { DateTime } from 'luxon';
import { config } from '../config/env';

/** Build a UTC instant from a date (YYYY-MM-DD) and time (HH:mm) entered in the configured event timezone. */
export function parseLocalDateTime(date: string, time: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) return null;
  const dt = DateTime.fromISO(`${date}T${time}`, { zone: config.eventTimezone });
  return dt.isValid ? dt.toUTC().toJSDate() : null;
}

/** Parse an ISO-8601 timestamp that carries an explicit offset (or Z). */
export function parseIsoInstant(value: string): Date | null {
  if (!/(Z|[+-]\d{2}:?\d{2})$/i.test(value)) return null;
  const dt = DateTime.fromISO(value, { setZone: true });
  return dt.isValid ? dt.toUTC().toJSDate() : null;
}

export function splitDateTime(instant: Date): { date: string; time: string } {
  const dt = DateTime.fromJSDate(instant, { zone: config.eventTimezone });
  return { date: dt.toFormat('yyyy-MM-dd'), time: dt.toFormat('HH:mm') };
}

/** Start-of-day / end-of-day instants for a YYYY-MM-DD in the event timezone. */
export function dayBoundary(date: string, which: 'start' | 'end'): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
  const dt = DateTime.fromISO(date, { zone: config.eventTimezone });
  if (!dt.isValid) return null;
  return (which === 'start' ? dt.startOf('day') : dt.endOf('day')).toUTC().toJSDate();
}

export function escapeRegex(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export const roundMoney = (n: number): number => Math.round((n + Number.EPSILON) * 100) / 100;
