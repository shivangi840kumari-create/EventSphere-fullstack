import mongoose, { ClientSession, HydratedDocument, Types } from 'mongoose';
import { transactionsEnabled } from '../config/db';
import { Booking, IBooking } from '../models/Booking';
import { Event, IEvent } from '../models/Event';
import { badRequest, conflict, forbidden, notFound, AppError } from '../utils/errors';
import { roundMoney } from '../utils/time';
import { assertPositiveInt, asObjectId } from '../utils/validation';

/**
 * Concurrency strategy
 * --------------------
 * 1. Seats are reserved with ONE conditional atomic update:
 *      Event.findOneAndUpdate({_id, dateTime > now, availableSeats >= n}, {$inc: {availableSeats: -n}})
 *    MongoDB serialises writes to a single document, so two concurrent requests can never both
 *    succeed if there are not enough seats for both -> no overbooking, no negative seats.
 * 2. Cancellation first flips the booking with a conditional atomic update
 *      Booking.findOneAndUpdate({_id, user, status: 'confirmed'}, {status: 'cancelled'})
 *    Only ONE of N concurrent cancellations gets a document back, and only that one restores seats
 *    -> seats are restored exactly once.
 * 3. If the deployment is a replica set / mongos (detected at start-up), both flows additionally run
 *    inside a multi-document transaction. On a standalone server (no transaction support) the flows run
 *    without a transaction and use compensation: if the second write fails, the first is undone.
 *    (A hard process crash between the two writes on a standalone server can't be undone automatically.)
 */

async function inTransaction<T>(work: (session?: ClientSession) => Promise<T>): Promise<T> {
  if (!transactionsEnabled()) return work(undefined);
  const session = await mongoose.startSession();
  try {
    let result!: T;
    await session.withTransaction(async () => {
      result = await work(session);
    });
    return result;
  } finally {
    await session.endSession();
  }
}

export interface BookingResult {
  booking: HydratedDocument<IBooking>;
  event: HydratedDocument<IEvent>;
}

export async function bookTickets(userId: Types.ObjectId, eventIdRaw: string, rawTickets: unknown): Promise<BookingResult> {
  const eventId = asObjectId(eventIdRaw, 'event');

  // 2. event exists  3. not in the past  (cheap pre-checks; the atomic update below re-checks both)
  const existing = await Event.findById(eventId);
  if (!existing) throw notFound('Event not found');
  if (existing.dateTime.getTime() <= Date.now()) throw badRequest('This event has already started or passed and cannot be booked');

  // 4/5. whole number >= 1
  const tickets = assertPositiveInt(rawTickets, 'tickets');

  return inTransaction(async (session) => {
    const now = new Date();
    // 6/8. atomic reservation: only succeeds while enough seats remain and the event has not started
    const event = await Event.findOneAndUpdate(
      { _id: eventId, dateTime: { $gt: now }, availableSeats: { $gte: tickets } },
      { $inc: { availableSeats: -tickets } },
      { returnDocument: 'after', session }
    );
    if (!event) {
      const current = await Event.findById(eventId).session(session ?? null);
      if (!current) throw notFound('Event not found');
      if (current.dateTime.getTime() <= now.getTime()) throw badRequest('This event has already started or passed and cannot be booked');
      throw conflict(
        current.availableSeats === 0
          ? 'This event is sold out'
          : `Only ${current.availableSeats} seat${current.availableSeats === 1 ? '' : 's'} available, requested ${tickets}`,
        { availableSeats: current.availableSeats, requested: tickets }
      );
    }

    // 7. total computed on the backend from the price at booking time (stored as a snapshot)
    const pricePerTicket = event.price;
    try {
      const [booking] = await Booking.create(
        [
          {
            user: userId,
            event: event._id,
            tickets,
            pricePerTicket,
            totalPrice: roundMoney(pricePerTicket * tickets),
            bookedAt: now,
            status: 'confirmed',
          },
        ],
        { session }
      );
      return { booking, event };
    } catch (err) {
      if (!session) {
        // standalone: compensate the seat reservation
        await Event.updateOne({ _id: eventId }, { $inc: { availableSeats: tickets } });
      }
      throw err;
    }
  });
}

export async function cancelBooking(userId: Types.ObjectId, bookingIdRaw: string): Promise<BookingResult> {
  const bookingId = asObjectId(bookingIdRaw, 'booking');
  const booking = await Booking.findById(bookingId);
  if (!booking) throw notFound('Booking not found');
  if (!booking.user.equals(userId)) throw forbidden('You can only cancel your own bookings');
  if (booking.status === 'cancelled') throw conflict('Booking is already cancelled');

  const event = await Event.findById(booking.event);
  if (!event) throw notFound('Event for this booking no longer exists');
  if (event.dateTime.getTime() <= Date.now()) throw badRequest('Cancellation is only allowed before the event starts');

  return inTransaction(async (session) => {
    // Winner-takes-all flip: only one concurrent request matches status:'confirmed'.
    const flipped = await Booking.findOneAndUpdate(
      { _id: bookingId, user: userId, status: 'confirmed' },
      { $set: { status: 'cancelled', cancelledAt: new Date() } },
      { returnDocument: 'after', session }
    );
    if (!flipped) throw conflict('Booking is already cancelled');

    try {
      const updatedEvent = await Event.findOneAndUpdate(
        { _id: flipped.event },
        { $inc: { availableSeats: flipped.tickets } },
        { returnDocument: 'after', session }
      );
      if (!updatedEvent) throw new AppError(500, 'Failed to restore seats');
      return { booking: flipped, event: updatedEvent };
    } catch (err) {
      if (!session) {
        // standalone: compensate -> put the booking back so seats and status stay consistent
        await Booking.updateOne({ _id: bookingId, status: 'cancelled' }, { $set: { status: 'confirmed' }, $unset: { cancelledAt: 1 } });
      }
      throw err;
    }
  });
}

export async function listUserBookings(userId: Types.ObjectId) {
  return Booking.find({ user: userId }).sort({ bookedAt: -1, _id: -1 }).populate('event');
}
