import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Calendar, CheckCircle2, Clock, MapPin, ShieldAlert, Tag, Ticket } from 'lucide-react';
import { BookingItem, EventItem } from '../types';
import {
  formatCurrency,
  formatDateTime,
  hasEventStarted,
  isEventSoldOut,
  validateTicketQuantity,
} from '../utils/businessRules';
import { useAuth } from '../context/AuthContext';

interface EventDetailsPageProps {
  events: EventItem[];
  loading: boolean;
  onBookTickets: (event: EventItem, quantity: number) => Promise<BookingItem>;
  onNotify: (type: 'success' | 'error', message: string) => void;
}

export const EventDetailsPage: React.FC<EventDetailsPageProps> = ({
  events,
  loading,
  onBookTickets,
  onNotify,
}) => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const { isAuthenticated } = useAuth();

  const event = events.find((e) => e.id === id || e.eventCode === id);

  const [quantityInput, setQuantityInput] = useState<string>('1');
  const [validationError, setValidationError] = useState<string | null>(null);
  const [bookingLoading, setBookingLoading] = useState(false);
  const [confirmedBooking, setConfirmedBooking] = useState<BookingItem | null>(null);

  useEffect(() => {
    setValidationError(null);
    setConfirmedBooking(null);
    setQuantityInput('1');
  }, [id]);

  if (loading) {
    return (
      <div className="animate-pulse rounded-2xl border border-slate-200 bg-white p-8">
        <div className="h-8 w-1/2 rounded bg-slate-200" />
        <div className="mt-4 h-4 w-3/4 rounded bg-slate-200" />
        <div className="mt-8 h-32 rounded bg-slate-200" />
      </div>
    );
  }

  if (!event) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center">
        <h2 className="text-xl font-bold text-slate-900">Event Not Found</h2>
        <p className="mt-2 text-sm text-slate-600">
          The requested event could not be found. It may have been removed.
        </p>
        <Link
          to="/events"
          className="mt-4 inline-flex items-center gap-2 rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Events
        </Link>
      </div>
    );
  }

  const soldOut = isEventSoldOut(event);
  const started = hasEventStarted(event);
  const bookingDisabled = soldOut || started;

  const parsedQty = Number(quantityInput);
  const isWholePositive =
    quantityInput.trim() !== '' &&
    !quantityInput.includes('.') &&
    Number.isFinite(parsedQty) &&
    Number.isInteger(parsedQty) &&
    parsedQty >= 1;

  const totalPrice = isWholePositive ? parsedQty * event.price : 0;

  const handleQuantityChange = (rawValue: string) => {
    setQuantityInput(rawValue);
    if (rawValue.trim() === '') {
      setValidationError('Minimum ticket quantity is 1.');
      return;
    }
    if (rawValue.includes('.')) {
      setValidationError('Ticket quantity must be a whole number (decimals are not allowed).');
      return;
    }
    const num = Number(rawValue);
    if (!Number.isFinite(num) || !Number.isInteger(num) || num < 1) {
      setValidationError('Ticket quantity must be a whole number of at least 1.');
      return;
    }
    if (num > event.availableSeats) {
      setValidationError(`Cannot book more than ${event.availableSeats} available seats.`);
      return;
    }
    setValidationError(null);
  };

  const handleBookSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setConfirmedBooking(null);

    if (!isAuthenticated) {
      onNotify('error', 'Please log in to book tickets.');
      navigate('/login', { state: { from: location.pathname } });
      return;
    }

    if (quantityInput.includes('.')) {
      const msg = 'Ticket quantity must be a whole number.';
      setValidationError(msg);
      onNotify('error', msg);
      return;
    }

    const qty = Number(quantityInput);
    const check = validateTicketQuantity(qty, event);
    if (!check.valid) {
      const msg = check.error || 'Invalid ticket quantity.';
      setValidationError(msg);
      onNotify('error', msg);
      return;
    }

    setValidationError(null);
    setBookingLoading(true);
    try {
      const booking = await onBookTickets(event, qty);
      setConfirmedBooking(booking);
      setQuantityInput('1');
      onNotify('success', `Booking ${booking.id} confirmed for ${qty} ticket(s)!`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Booking failed.';
      setValidationError(msg);
      onNotify('error', msg);
    } finally {
      setBookingLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <Link
        to="/events"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-slate-900"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Events
      </Link>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
        {/* Left: Event Details */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-2 sm:p-8">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-brand-50 px-3 py-1 text-xs font-bold text-brand-700">
              <Tag className="h-3.5 w-3.5" />
              {event.category}
            </span>
            <span className="rounded-md bg-slate-100 px-2.5 py-1 font-mono text-xs font-semibold text-slate-700">
              Code: {event.eventCode}
            </span>
            <span className="rounded-md bg-slate-100 px-2.5 py-1 font-mono text-xs text-slate-600">
              ID: {event.id}
            </span>
          </div>

          <h1 className="mt-4 text-2xl font-extrabold text-slate-900 sm:text-3xl">{event.name}</h1>
          <p className="mt-3 text-base leading-relaxed text-slate-600">
            {event.description || 'Official event admission via EventSphere.'}
          </p>

          <dl className="mt-6 grid grid-cols-1 gap-4 border-t border-slate-100 pt-6 sm:grid-cols-2">
            <div className="flex items-start gap-3">
              <MapPin className="mt-0.5 h-5 w-5 text-brand-600" />
              <div>
                <dt className="text-xs font-semibold uppercase text-slate-400">Venue</dt>
                <dd className="text-sm font-semibold text-slate-900">{event.venue}</dd>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Calendar className="mt-0.5 h-5 w-5 text-brand-600" />
              <div>
                <dt className="text-xs font-semibold uppercase text-slate-400">Event Date</dt>
                <dd className="text-sm font-semibold text-slate-900">{formatDateTime(event.date)}</dd>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Clock className="mt-0.5 h-5 w-5 text-brand-600" />
              <div>
                <dt className="text-xs font-semibold uppercase text-slate-400">Start Time</dt>
                <dd className="text-sm font-semibold text-slate-900">{event.time}</dd>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Ticket className="mt-0.5 h-5 w-5 text-brand-600" />
              <div>
                <dt className="text-xs font-semibold uppercase text-slate-400">Ticket Price</dt>
                <dd className="text-base font-bold text-slate-900">{formatCurrency(event.price)}</dd>
              </div>
            </div>
          </dl>
        </div>

        {/* Right: Booking Card */}
        <aside className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <div>
              <p className="text-xs font-semibold uppercase text-slate-400">Price per Ticket</p>
              <p className="text-2xl font-extrabold text-slate-900">{formatCurrency(event.price)}</p>
            </div>
            <div className="text-right">
              <p className="text-xs font-semibold uppercase text-slate-400">Available Seats</p>
              <p
                className={`text-lg font-bold ${
                  soldOut ? 'text-rose-600' : 'text-emerald-600'
                }`}
              >
                {event.availableSeats}
              </p>
            </div>
          </div>

          {soldOut ? (
            <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
              <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
              <div>
                <p className="font-bold">Sold Out</p>
                <p className="mt-0.5">No tickets remain available for this event.</p>
              </div>
            </div>
          ) : started ? (
            <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
              <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
              <div>
                <p className="font-bold">Event Already Started</p>
                <p className="mt-0.5">Tickets cannot be booked once an event has started or passed.</p>
              </div>
            </div>
          ) : (
            <form onSubmit={handleBookSubmit} className="mt-5 space-y-4">
              <div>
                <label htmlFor="ticket-quantity" className="block text-sm font-semibold text-slate-700">
                  Ticket Quantity
                </label>
                <input
                  id="ticket-quantity"
                  type="number"
                  min={1}
                  max={event.availableSeats}
                  step={1}
                  value={quantityInput}
                  onChange={(e) => handleQuantityChange(e.target.value)}
                  disabled={bookingDisabled || bookingLoading}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm font-semibold text-slate-900 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                />
                <p className="mt-1 text-xs text-slate-500">
                  Whole numbers only (1 to {event.availableSeats} available).
                </p>
              </div>

              {validationError && (
                <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
                  {validationError}
                </div>
              )}

              <div className="flex items-center justify-between rounded-xl bg-slate-50 px-4 py-3">
                <span className="text-sm font-medium text-slate-600">Total Price</span>
                <span className="text-lg font-extrabold text-slate-900">
                  {formatCurrency(totalPrice)}
                </span>
              </div>

              <button
                type="submit"
                disabled={bookingLoading || Boolean(validationError)}
                className="w-full rounded-xl bg-brand-600 px-4 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {bookingLoading ? 'Confirming Booking...' : 'Book Tickets'}
              </button>
            </form>
          )}

          {confirmedBooking && (
            <div className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
              <div className="flex items-center gap-2 font-bold">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                Booking Confirmed
              </div>
              <p className="mt-1 text-xs">
                Booking ID: <span className="font-mono font-semibold">{confirmedBooking.id}</span>
              </p>
              <p className="text-xs">
                Tickets: <strong>{confirmedBooking.ticketsCount}</strong> • Total:{' '}
                <strong>{formatCurrency(confirmedBooking.totalPrice)}</strong>
              </p>
              <Link
                to="/my-bookings"
                className="mt-3 inline-block text-xs font-bold text-emerald-800 underline"
              >
                View in My Bookings →
              </Link>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
};
