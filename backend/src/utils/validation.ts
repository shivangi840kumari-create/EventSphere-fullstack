import { Types } from 'mongoose';
import { CATEGORIES, Category } from '../models/Event';
import { badRequest } from './errors';
import { parseIsoInstant, parseLocalDateTime } from './time';

export function asObjectId(id: unknown, label: string): Types.ObjectId {
  if (typeof id !== 'string' || !Types.ObjectId.isValid(id) || String(new Types.ObjectId(id)) !== id.toLowerCase()) {
    throw badRequest(`Invalid ${label} id`);
  }
  return new Types.ObjectId(id);
}

/** A strict positive integer: a JSON number (not a string), whole, >= 1, safe. */
export function assertPositiveInt(value: unknown, field: string): number {
  if (value === undefined || value === null) throw badRequest(`${field} is required`);
  if (typeof value !== 'number' || !Number.isFinite(value)) throw badRequest(`${field} must be a number`);
  if (!Number.isInteger(value) || !Number.isSafeInteger(value)) throw badRequest(`${field} must be a whole number`);
  if (value < 1) throw badRequest(`${field} must be at least 1`);
  return value;
}

/** First defined alias wins (the frontend sends `quantity` + `ticketsCount`, the assessment uses `tickets`). */
export function pick(body: Record<string, unknown>, ...keys: string[]): unknown {
  for (const k of keys) if (body[k] !== undefined) return body[k];
  return undefined;
}

export function parseCategory(value: unknown): Category {
  if (typeof value !== 'string') throw badRequest(`category must be one of: ${CATEGORIES.join(', ')}`);
  const m = CATEGORIES.find((c) => c.toLowerCase() === value.trim().toLowerCase());
  if (!m) throw badRequest(`category must be one of: ${CATEGORIES.join(', ')}`);
  return m;
}

export function requireString(v: unknown, field: string, max: number): string {
  if (typeof v !== 'string' || !v.trim()) throw badRequest(`${field} is required`);
  if (v.trim().length > max) throw badRequest(`${field} must be at most ${max} characters`);
  return v.trim();
}

export interface EventInput {
  eventCode?: string;
  name?: string;
  description?: string;
  venue?: string;
  category?: Category;
  dateTime?: Date;
  price?: number;
  totalSeats?: number;
  availableSeats?: number;
  featured?: boolean;
  imageUrl?: string;
}

function nonNegInt(v: unknown, field: string): number {
  if (typeof v !== 'number' || !Number.isFinite(v)) throw badRequest(`${field} must be a number`);
  if (!Number.isSafeInteger(v) || v < 0) throw badRequest(`${field} must be a whole number of 0 or more`);
  return v;
}

/**
 * Validate an event payload. `partial` (update) only validates fields that are present;
 * on creation every required field must be present.
 */
export function parseEventInput(body: Record<string, unknown>, partial: boolean): EventInput {
  const out: EventInput = {};
  const has = (k: string) => body[k] !== undefined;
  const need = (k: string) => {
    if (!partial && !has(k)) throw badRequest(`${k} is required`);
    return has(k);
  };

  if (need('eventCode')) out.eventCode = requireString(body.eventCode, 'eventCode', 40);
  if (need('name')) out.name = requireString(body.name, 'name', 200);
  if (need('venue')) out.venue = requireString(body.venue, 'venue', 200);
  if (need('category')) out.category = parseCategory(body.category);
  if (has('description')) {
    if (typeof body.description !== 'string') throw badRequest('description must be a string');
    out.description = body.description.trim().slice(0, 5000);
  }

  // Date/time: either `dateTime` (ISO with offset) or `date` (YYYY-MM-DD) + `time` (HH:mm) in EVENT_TIMEZONE.
  const hasDT = has('dateTime');
  const hasDate = has('date');
  const hasTime = has('time');
  if (hasDT) {
    if (typeof body.dateTime !== 'string') throw badRequest('dateTime must be an ISO-8601 string with a UTC offset');
    const d = parseIsoInstant(body.dateTime);
    if (!d) throw badRequest('dateTime must be an ISO-8601 string with a UTC offset, e.g. 2030-01-01T18:00:00+05:30');
    out.dateTime = d;
  } else if (hasDate || hasTime) {
    if (!(hasDate && hasTime)) throw badRequest('Both date (YYYY-MM-DD) and time (HH:mm) are required');
    if (typeof body.date !== 'string' || typeof body.time !== 'string') throw badRequest('date and time must be strings');
    const d = parseLocalDateTime(body.date.trim(), body.time.trim());
    if (!d) throw badRequest('Invalid date (YYYY-MM-DD) or time (HH:mm)');
    out.dateTime = d;
  } else if (!partial) {
    throw badRequest('Event date (YYYY-MM-DD) and time (HH:mm) are required');
  }

  if (need('price')) {
    const p = body.price;
    if (typeof p !== 'number' || !Number.isFinite(p) || p < 0) throw badRequest('price must be a number of 0 or more');
    out.price = p;
  }
  const seats = pick(body, 'availableSeats', 'seatsAvailable', 'seats');
  if (seats === undefined && !partial) throw badRequest('availableSeats is required');
  if (seats !== undefined) out.availableSeats = nonNegInt(seats, 'availableSeats');
  if (has('totalSeats')) out.totalSeats = nonNegInt(body.totalSeats, 'totalSeats');
  if (has('featured')) {
    if (typeof body.featured !== 'boolean') throw badRequest('featured must be true or false');
    out.featured = body.featured;
  }
  if (has('imageUrl')) {
    if (body.imageUrl !== null && typeof body.imageUrl !== 'string') throw badRequest('imageUrl must be a string');
    out.imageUrl = typeof body.imageUrl === 'string' ? body.imageUrl.trim() : undefined;
  }
  if (out.totalSeats !== undefined && out.availableSeats !== undefined && out.totalSeats < out.availableSeats) {
    throw badRequest('totalSeats cannot be less than availableSeats');
  }
  return out;
}
