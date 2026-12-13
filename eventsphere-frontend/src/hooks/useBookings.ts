import { useCallback, useEffect, useState } from 'react';
import { BookingItem, EventItem } from '../types';
import { bookEventTickets, cancelBookingById, fetchMyBookings } from '../services/bookingService';

export function useBookings(enabled: boolean, events: EventItem[], onSeatChange?: (eventId: string, availableSeats: number) => void) {
  const [bookings, setBookings] = useState<BookingItem[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const loadBookings = useCallback(async () => {
    if (!enabled) {
      setBookings([]);
      setLoading(false);
      setError(null);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const data = await fetchMyBookings(events);
      setBookings(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load bookings.');
    } finally {
      setLoading(false);
    }
  }, [enabled, events]);

  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  const createBooking = useCallback(
    async (event: EventItem, ticketsCount: number): Promise<BookingItem> => {
      const { booking, updatedEvent } = await bookEventTickets(event, ticketsCount);
      setBookings((prev) => [booking, ...prev]);
      if (onSeatChange) {
        const nextSeats = updatedEvent ? updatedEvent.availableSeats : Math.max(0, event.availableSeats - ticketsCount);
        onSeatChange(event.id, nextSeats);
      }
      return booking;
    },
    [onSeatChange]
  );

  const cancelBooking = useCallback(
    async (booking: BookingItem): Promise<void> => {
      const cancellation = await cancelBookingById(booking.id);
      setBookings((prev) =>
        prev.map((b) => (b.id === booking.id ? { ...b, status: 'CANCELLED' } : b))
      );
      if (onSeatChange) {
        const matchedEvent = events.find((e) => e.id === booking.eventId);
        if (matchedEvent) {
          onSeatChange(matchedEvent.id, cancellation.availableSeats ?? matchedEvent.availableSeats + booking.ticketsCount);
        }
      }
    },
    [events, onSeatChange]
  );

  return {
    bookings,
    loading,
    error,
    loadBookings,
    createBooking,
    cancelBooking,
  };
}
