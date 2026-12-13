import { BookingItem, BookingStatus, EventItem } from '../types';
import { createApiClient, extractApiErrorMessage } from './apiClient';

function normalizeStatus(raw?: string): BookingStatus {
  return raw?.toUpperCase() === 'CANCELLED' ? 'CANCELLED' : 'CONFIRMED';
}

export function normalizeBooking(raw: Record<string, unknown>, fallbackEvent?: EventItem): BookingItem {
  const eventObj = (raw.event && typeof raw.event === 'object' ? raw.event : {}) as Record<string, unknown>;
  const ticketsCount = Number(raw.ticketsCount ?? raw.quantity ?? raw.seats ?? raw.numberOfTickets ?? 1);
  const pricePerTicket = Number(eventObj.price ?? fallbackEvent?.price ?? 0);
  const totalPrice = Number(raw.totalPrice ?? raw.amount ?? ticketsCount * pricePerTicket);

  return {
    id: String(raw.id ?? raw.bookingId ?? `bkg-${Date.now()}`),
    userId: String(raw.userId ?? raw.customerId ?? ''),
    eventId: String(raw.eventId ?? eventObj.id ?? fallbackEvent?.id ?? ''),
    eventCode: String(raw.eventCode ?? eventObj.eventCode ?? fallbackEvent?.eventCode ?? ''),
    eventName: String(raw.eventName ?? eventObj.name ?? fallbackEvent?.name ?? 'Event'),
    eventDate: String(raw.eventDate ?? eventObj.date ?? fallbackEvent?.date ?? '').slice(0, 10),
    eventTime: String(raw.eventTime ?? eventObj.time ?? fallbackEvent?.time ?? '18:00').slice(0, 5),
    venue: String(raw.venue ?? eventObj.venue ?? fallbackEvent?.venue ?? 'TBA'),
    ticketsCount: Number.isFinite(ticketsCount) ? ticketsCount : 1,
    totalPrice: Number.isFinite(totalPrice) ? totalPrice : 0,
    bookedAt: String(raw.bookedAt ?? raw.bookingDate ?? raw.createdAt ?? new Date().toISOString()),
    status: normalizeStatus(String(raw.status ?? raw.bookingStatus ?? 'CONFIRMED')),
  };
}

function extractBookingArray(payload: unknown): Record<string, unknown>[] {
  if (Array.isArray(payload)) return payload as Record<string, unknown>[];
  if (payload && typeof payload === 'object') {
    const obj = payload as Record<string, unknown>;
    if (Array.isArray(obj.data)) return obj.data as Record<string, unknown>[];
    if (Array.isArray(obj.bookings)) return obj.bookings as Record<string, unknown>[];
    if (Array.isArray(obj.content)) return obj.content as Record<string, unknown>[];
  }
  return [];
}

export async function bookEventTickets(
  event: EventItem,
  ticketsCount: number
): Promise<{ booking: BookingItem; updatedEvent?: EventItem }> {
  try {
    const client = createApiClient();
    const response = await client.post(`/api/events/${encodeURIComponent(event.id)}/book`, {
      tickets: ticketsCount,
    });
    const body = response.data && typeof response.data === 'object' ? (response.data as Record<string, unknown>) : {};
    const bookingRaw =
      body.booking && typeof body.booking === 'object'
        ? (body.booking as Record<string, unknown>)
        : body.data && typeof body.data === 'object'
        ? (body.data as Record<string, unknown>)
        : body;

    const booking = normalizeBooking(bookingRaw, event);
    const updatedEvent =
      typeof body.availableSeats === 'number' || typeof body.seatsAvailable === 'number'
        ? {
            ...event,
            availableSeats: Number(body.availableSeats ?? body.seatsAvailable),
          }
        : undefined;

    return { booking, updatedEvent };
  } catch (err) {
    throw new Error(extractApiErrorMessage(err, 'Unable to complete ticket booking.'));
  }
}

export async function fetchMyBookings(events: EventItem[] = []): Promise<BookingItem[]> {
  try {
    const client = createApiClient();
    const response = await client.get('/api/bookings/me');
    const eventMap = new Map(events.map((e) => [e.id, e]));
    return extractBookingArray(response.data).map((raw) => {
      const evId = String(raw.eventId ?? '');
      return normalizeBooking(raw, eventMap.get(evId));
    });
  } catch (err) {
    throw new Error(extractApiErrorMessage(err, 'Failed to load your bookings.'));
  }
}

export async function cancelBookingById(bookingId: string): Promise<{ availableSeats?: number }> {
  try {
    const client = createApiClient();
    const response = await client.post(`/api/bookings/${encodeURIComponent(bookingId)}/cancel`);
    const availableSeats = Number(response.data?.availableSeats);
    return Number.isFinite(availableSeats) ? { availableSeats } : {};
  } catch (err) {
    throw new Error(extractApiErrorMessage(err, 'Failed to cancel booking.'));
  }
}
