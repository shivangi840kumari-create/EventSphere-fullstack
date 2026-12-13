import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Ban, Calendar, Ticket } from 'lucide-react';
import { BookingItem } from '../types';
import { canCancelBooking, formatCurrency, formatDateTime } from '../utils/businessRules';
import { ConfirmModal } from '../components/ConfirmModal';
import { EmptyState } from '../components/EmptyState';

interface MyBookingsPageProps {
  bookings: BookingItem[];
  loading: boolean;
  error: string | null;
  onCancelBooking: (booking: BookingItem) => Promise<void>;
  onNotify: (type: 'success' | 'error', message: string) => void;
}

export const MyBookingsPage: React.FC<MyBookingsPageProps> = ({
  bookings,
  loading,
  error,
  onCancelBooking,
  onNotify,
}) => {
  const [targetBooking, setTargetBooking] = useState<BookingItem | null>(null);
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  const handleConfirmCancel = async () => {
    if (!targetBooking) return;
    setCancellingId(targetBooking.id);
    try {
      await onCancelBooking(targetBooking);
      onNotify('success', `Booking ${targetBooking.id} has been cancelled.`);
      setTargetBooking(null);
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Failed to cancel booking.');
    } finally {
      setCancellingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-extrabold text-slate-900">My Bookings</h1>
        <p className="mt-1 text-sm text-slate-600">
          View your ticket reservations and cancel confirmed bookings before the event starts.
        </p>
      </div>

      {loading ? (
        <div className="animate-pulse space-y-3">
          <div className="h-16 rounded-xl bg-slate-200" />
          <div className="h-16 rounded-xl bg-slate-200" />
        </div>
      ) : error ? (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm font-medium text-rose-800">
          {error}
        </div>
      ) : bookings.length === 0 ? (
        <EmptyState
          title="No bookings yet"
          description="You haven't booked any event tickets yet. Explore upcoming events to reserve seats."
          actionLabel="Explore Events"
          onAction={() => {}}
        />
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
          <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
            <thead className="bg-slate-50 text-xs font-bold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3.5">Booking ID</th>
                <th className="px-4 py-3.5">Event</th>
                <th className="px-4 py-3.5">Event Date & Time</th>
                <th className="px-4 py-3.5">Tickets</th>
                <th className="px-4 py-3.5">Total Price</th>
                <th className="px-4 py-3.5">Booking Date</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-4 py-3.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {bookings.map((booking) => {
                const cancelCheck = canCancelBooking(booking);
                const isCancelled = booking.status === 'CANCELLED';

                return (
                  <tr key={booking.id} className="hover:bg-slate-50/70">
                    <td className="whitespace-nowrap px-4 py-4 font-mono text-xs font-semibold text-slate-800">
                      {booking.id}
                    </td>
                    <td className="px-4 py-4">
                      <Link
                        to={`/events/${encodeURIComponent(booking.eventId)}`}
                        className="font-semibold text-slate-900 hover:text-brand-600"
                      >
                        {booking.eventName}
                      </Link>
                      <p className="text-xs text-slate-500">{booking.venue}</p>
                    </td>
                    <td className="whitespace-nowrap px-4 py-4 text-slate-700">
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5 text-slate-400" />
                        {formatDateTime(booking.eventDate, booking.eventTime)}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-4 font-medium text-slate-800">
                      <span className="inline-flex items-center gap-1">
                        <Ticket className="h-3.5 w-3.5 text-slate-400" />
                        {booking.ticketsCount}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-4 font-bold text-slate-900">
                      {formatCurrency(booking.totalPrice)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-4 text-xs text-slate-600">
                      {formatDateTime(booking.bookedAt)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-4">
                      {isCancelled ? (
                        <span className="inline-flex rounded-full bg-rose-100 px-2.5 py-0.5 text-xs font-semibold text-rose-700">
                          Cancelled
                        </span>
                      ) : (
                        <span className="inline-flex rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                          Confirmed
                        </span>
                      )}
                    </td>
                    <td className="whitespace-nowrap px-4 py-4 text-right">
                      {!isCancelled && cancelCheck.allowed ? (
                        <button
                          type="button"
                          onClick={() => setTargetBooking(booking)}
                          disabled={cancellingId === booking.id}
                          className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-100 disabled:opacity-50"
                        >
                          <Ban className="h-3.5 w-3.5" />
                          Cancel Booking
                        </button>
                      ) : (
                        <span
                          title={cancelCheck.reason || 'Cancellation unavailable'}
                          className="text-xs font-medium text-slate-400"
                        >
                          {isCancelled ? 'Cancelled' : 'Started / Locked'}
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <ConfirmModal
        open={Boolean(targetBooking)}
        title="Cancel Booking?"
        description={
          targetBooking
            ? `Are you sure you want to cancel booking ${targetBooking.id} for "${targetBooking.eventName}" (${targetBooking.ticketsCount} ticket(s))?`
            : ''
        }
        confirmLabel="Yes, Cancel Booking"
        cancelLabel="Keep Booking"
        danger
        loading={Boolean(cancellingId)}
        onConfirm={handleConfirmCancel}
        onCancel={() => setTargetBooking(null)}
      />
    </div>
  );
};
