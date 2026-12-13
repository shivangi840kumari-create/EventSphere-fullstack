import { describe, expect, it } from 'vitest';
import { canCancelBooking, hasEventStarted, validateTicketQuantity } from './businessRules';

const futureEvent = { date: '2099-06-15', time: '18:30', availableSeats: 4 };

describe('event booking rules', () => {
  it('accepts a positive whole ticket quantity within available inventory', () => {
    expect(validateTicketQuantity(2, futureEvent, new Date('2099-01-01T00:00:00Z'))).toEqual({ valid: true });
  });

  it.each([0, -1, 1.5, '2', null])('rejects invalid ticket quantity %p', (quantity) => {
    expect(validateTicketQuantity(quantity, futureEvent, new Date('2099-01-01T00:00:00Z')).valid).toBe(false);
  });

  it('rejects requests exceeding available seats without changing the inventory', () => {
    const result = validateTicketQuantity(5, futureEvent, new Date('2099-01-01T00:00:00Z'));
    expect(result).toMatchObject({ valid: false, error: 'Only 4 seats available.' });
    expect(futureEvent.availableSeats).toBe(4);
  });

  it('blocks booking after event start', () => {
    expect(hasEventStarted({ date: '2025-01-01', time: '10:00' }, new Date('2025-01-01T10:00:00'))).toBe(true);
    expect(validateTicketQuantity(1, futureEvent, new Date('2100-01-01T00:00:00Z')).valid).toBe(false);
  });

  it('allows cancellation only for confirmed bookings before the event', () => {
    const booking = { status: 'CONFIRMED' as const, eventDate: '2099-06-15', eventTime: '18:30' };
    expect(canCancelBooking(booking, new Date('2099-01-01T00:00:00Z')).allowed).toBe(true);
    expect(canCancelBooking({ ...booking, status: 'CANCELLED' }, new Date('2099-01-01T00:00:00Z')).allowed).toBe(false);
    expect(canCancelBooking(booking, new Date('2100-01-01T00:00:00Z')).allowed).toBe(false);
  });
});
