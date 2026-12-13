import { QueryFilter, Types } from 'mongoose';
import { Booking } from '../models/Booking';
import { CODE_COLLATION, Event, IEvent } from '../models/Event';
import { badRequest, conflict, notFound } from '../utils/errors';
import { dayBoundary, escapeRegex } from '../utils/time';
import { assertPositiveInt, asObjectId, EventInput, parseCategory, parseEventInput, pick } from '../utils/validation';

async function assertCodeFree(code: string, exceptId?: Types.ObjectId) {
  const q: QueryFilter<IEvent> = { eventCode: code };
  if (exceptId) q._id = { $ne: exceptId };
  const dup = await Event.findOne(q).collation(CODE_COLLATION).select('_id');
  if (dup) throw conflict(`Event code "${code}" already exists`);
}

export async function createEvent(body: Record<string, unknown>) {
  const input = parseEventInput(body, false);
  await assertCodeFree(input.eventCode!);
  // E11000 from the unique index (race between the check above and the insert) is mapped to 409 by the error handler.
  return Event.create({
    ...input,
    totalSeats: input.totalSeats ?? input.availableSeats,
  });
}

export async function updateEvent(idRaw: string, body: Record<string, unknown>) {
  const id = asObjectId(idRaw, 'event');
  const input: EventInput = parseEventInput(body, true);
  const existing = await Event.findById(id);
  if (!existing) throw notFound('Event not found');
  if (input.eventCode !== undefined) await assertCodeFree(input.eventCode, id);

  const set: Record<string, unknown> = { ...input };
  const unset: Record<string, 1> = {};
  if ('imageUrl' in input && !input.imageUrl) {
    delete set.imageUrl;
    unset.imageUrl = 1;
  }
  if (input.availableSeats !== undefined && input.totalSeats === undefined) {
    set.totalSeats = Math.max(existing.totalSeats, input.availableSeats);
  }
  if (input.totalSeats !== undefined && input.availableSeats === undefined && input.totalSeats < existing.availableSeats) {
    throw badRequest('totalSeats cannot be less than availableSeats');
  }
  const update: Record<string, unknown> = { $set: set };
  if (Object.keys(unset).length) update.$unset = unset;
  // Price changes only affect future bookings: bookings store their own price snapshot.
  return Event.findByIdAndUpdate(id, update, { returnDocument: 'after', runValidators: true });
}

export async function deleteEvent(idRaw: string) {
  const id = asObjectId(idRaw, 'event');
  if (await Booking.exists({ event: id })) {
    throw conflict('Cannot delete an event that has bookings. Cancel or keep the event instead.');
  }
  const deleted = await Event.findByIdAndDelete(id);
  if (!deleted) throw notFound('Event not found');
  return deleted;
}

export async function addSeats(idRaw: string, body: Record<string, unknown>) {
  const id = asObjectId(idRaw, 'event');
  const seats = assertPositiveInt(pick(body, 'seats', 'additionalSeats'), 'seats');
  const updated = await Event.findByIdAndUpdate(
    id,
    { $inc: { availableSeats: seats, totalSeats: seats } },
    { returnDocument: 'after' }
  );
  if (!updated) throw notFound('Event not found');
  return updated;
}

export async function getEvent(idRaw: string) {
  const ev = await Event.findById(asObjectId(idRaw, 'event'));
  if (!ev) throw notFound('Event not found');
  return ev;
}

function numberParam(v: unknown, name: string): number | undefined {
  if (v === undefined || v === '') return undefined;
  if (typeof v !== 'string' || v.trim() === '' || !Number.isFinite(Number(v))) throw badRequest(`${name} must be a number`);
  return Number(v);
}

function strParam(v: unknown, name: string): string | undefined {
  if (v === undefined || v === '') return undefined;
  if (typeof v !== 'string') throw badRequest(`${name} must be a single text value`);
  return v.trim() || undefined;
}

/** Upcoming events, optionally narrowed by any combination of filters (AND semantics). */
export async function searchEvents(query: Record<string, unknown> = {}) {
  const filter: QueryFilter<IEvent> = {};
  const now = new Date();

  const name = strParam(query.name, 'name');
  if (name) filter.name = { $regex: escapeRegex(name), $options: 'i' };
  const venue = strParam(query.venue, 'venue');
  if (venue) filter.venue = { $regex: escapeRegex(venue), $options: 'i' };
  const category = strParam(query.category, 'category');
  if (category) filter.category = parseCategory(category);

  const startDate = strParam(query.startDate, 'startDate');
  const endDate = strParam(query.endDate, 'endDate');
  const range: Record<string, Date> = { $gt: now }; // always upcoming only
  if (startDate) {
    const s = dayBoundary(startDate, 'start');
    if (!s) throw badRequest('startDate must be a valid date in YYYY-MM-DD format');
    if (s > now) {
      delete range.$gt;
      range.$gte = s;
    }
  }
  if (endDate) {
    const e = dayBoundary(endDate, 'end');
    if (!e) throw badRequest('endDate must be a valid date in YYYY-MM-DD format');
    range.$lte = e;
  }
  if (startDate && endDate && dayBoundary(startDate, 'start')! > dayBoundary(endDate, 'end')!) {
    throw badRequest('startDate must not be after endDate');
  }
  filter.dateTime = range;

  const minPrice = numberParam(query.minPrice, 'minPrice');
  const maxPrice = numberParam(query.maxPrice, 'maxPrice');
  if (minPrice !== undefined && minPrice < 0) throw badRequest('minPrice must be 0 or more');
  if (maxPrice !== undefined && maxPrice < 0) throw badRequest('maxPrice must be 0 or more');
  if (minPrice !== undefined && maxPrice !== undefined && minPrice > maxPrice) throw badRequest('minPrice must not exceed maxPrice');
  if (minPrice !== undefined || maxPrice !== undefined) {
    filter.price = {
      ...(minPrice !== undefined ? { $gte: minPrice } : {}),
      ...(maxPrice !== undefined ? { $lte: maxPrice } : {}),
    };
  }
  return Event.find(filter).sort({ dateTime: 1, _id: 1 });
}

export const listUpcomingEvents = () => searchEvents({});
