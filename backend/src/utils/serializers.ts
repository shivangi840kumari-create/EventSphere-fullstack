import { HydratedDocument } from 'mongoose';
import { IBooking } from '../models/Booking';
import { IEvent } from '../models/Event';
import { splitDateTime } from './time';

type EventLike = HydratedDocument<IEvent>;

/** Shape the existing EventSphere frontend consumes (see its bookingService.normalizeBooking). */
export function serializeBooking(b: HydratedDocument<IBooking>, event?: EventLike | null) {
  const populated = event ?? ((b.populated('event') ? (b.event as unknown as EventLike) : null) as EventLike | null);
  const eventJson = populated ? populated.toJSON() : null;
  const eventId = populated ? String(populated._id) : String(b.event);
  const { date, time } = populated ? splitDateTime(populated.dateTime) : { date: '', time: '' };
  return {
    id: String(b._id),
    userId: String(b.user),
    eventId,
    eventCode: populated?.eventCode,
    eventName: populated?.name,
    eventDate: date,
    eventTime: time,
    venue: populated?.venue,
    tickets: b.tickets,
    ticketsCount: b.tickets,
    pricePerTicket: b.pricePerTicket,
    totalPrice: b.totalPrice,
    bookedAt: b.bookedAt.toISOString(),
    status: b.status,
    cancelledAt: b.cancelledAt ? b.cancelledAt.toISOString() : null,
    event: eventJson,
  };
}
