import { BookingItem, EventItem } from '../types';

export function getEventStartDateTime(date: string, time: string): Date {
  const safeTime = time && /^\d{2}:\d{2}$/.test(time) ? `${time}:00` : '00:00:00';
  return new Date(`${date}T${safeTime}`);
}

export function hasEventStarted(event: Pick<EventItem, 'date' | 'time'>, now: Date = new Date()): boolean {
  const start = getEventStartDateTime(event.date, event.time);
  if (Number.isNaN(start.getTime())) return false;
  return start.getTime() <= now.getTime();
}

export function isUpcomingEvent(event: Pick<EventItem, 'date' | 'time'>, now: Date = new Date()): boolean {
  return !hasEventStarted(event, now);
}

export function isEventSoldOut(event: Pick<EventItem, 'availableSeats'>): boolean {
  return event.availableSeats <= 0;
}

export function validateTicketQuantity(
  quantity: unknown,
  event: Pick<EventItem, 'availableSeats' | 'date' | 'time'>,
  now: Date = new Date()
): { valid: boolean; error?: string } {
  if (hasEventStarted(event, now)) {
    return { valid: false, error: 'This event has already started or passed and cannot be booked.' };
  }
  if (isEventSoldOut(event)) {
    return { valid: false, error: 'This event is sold out.' };
  }
  if (typeof quantity !== 'number' || !Number.isFinite(quantity) || !Number.isInteger(quantity)) {
    return { valid: false, error: 'Ticket quantity must be a whole number.' };
  }
  if (quantity < 1) {
    return { valid: false, error: 'Minimum ticket quantity is 1.' };
  }
  if (quantity > event.availableSeats) {
    return {
      valid: false,
      error: `Only ${event.availableSeats} seat${event.availableSeats === 1 ? '' : 's'} available.`,
    };
  }
  return { valid: true };
}

export function canCancelBooking(
  booking: Pick<BookingItem, 'status' | 'eventDate' | 'eventTime'>,
  now: Date = new Date()
): { allowed: boolean; reason?: string } {
  if (booking.status === 'CANCELLED') {
    return { allowed: false, reason: 'Booking is already cancelled.' };
  }
  const eventStart = getEventStartDateTime(booking.eventDate, booking.eventTime);
  if (!Number.isNaN(eventStart.getTime()) && eventStart.getTime() <= now.getTime()) {
    return { allowed: false, reason: 'Cancellation is only allowed before the event starts.' };
  }
  return { allowed: true };
}

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 2,
  }).format(amount);
}

export function formatDateTime(dateStr: string, timeStr?: string): string {
  const dt = timeStr ? getEventStartDateTime(dateStr, timeStr) : new Date(dateStr);
  if (Number.isNaN(dt.getTime())) return `${dateStr}${timeStr ? ` ${timeStr}` : ''}`;
  return dt.toLocaleString('en-US', {
    dateStyle: 'medium',
    timeStyle: timeStr ? 'short' : undefined,
  });
}
