import React from 'react';
import { Link } from 'react-router-dom';
import { Calendar, Clock, MapPin, Tag, Ticket } from 'lucide-react';
import { EventItem } from '../types';
import { formatCurrency, formatDateTime, hasEventStarted, isEventSoldOut } from '../utils/businessRules';

interface EventCardProps {
  event: EventItem;
}

const CATEGORY_STYLES: Record<string, string> = {
  Concert: 'bg-purple-100 text-purple-800 border-purple-200',
  Conference: 'bg-sky-100 text-sky-800 border-sky-200',
  Sports: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  Theatre: 'bg-amber-100 text-amber-800 border-amber-200',
};

export const EventCard: React.FC<EventCardProps> = ({ event }) => {
  const soldOut = isEventSoldOut(event);
  const started = hasEventStarted(event);
  const canBook = !soldOut && !started;

  return (
    <article className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
      <div>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <span
            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
              CATEGORY_STYLES[event.category] || 'bg-slate-100 text-slate-700 border-slate-200'
            }`}
          >
            <Tag className="h-3 w-3" />
            {event.category}
          </span>

          <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-xs font-medium text-slate-700">
            {event.eventCode}
          </span>
        </div>

        <div className="mb-2 flex items-center justify-between gap-2 text-xs text-slate-500">
          <span>ID: <strong className="font-mono text-slate-700">{event.id}</strong></span>
          {soldOut ? (
            <span className="rounded-full bg-rose-100 px-2.5 py-0.5 font-semibold text-rose-700">
              Sold Out
            </span>
          ) : started ? (
            <span className="rounded-full bg-slate-200 px-2.5 py-0.5 font-semibold text-slate-700">
              Started / Past
            </span>
          ) : (
            <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 font-semibold text-emerald-700">
              {event.availableSeats} seats left
            </span>
          )}
        </div>

        <h3 className="text-lg font-bold text-slate-900 line-clamp-1">{event.name}</h3>
        {event.description && (
          <p className="mt-1 text-sm text-slate-600 line-clamp-2">{event.description}</p>
        )}

        <div className="mt-4 space-y-2 border-t border-slate-100 pt-3 text-sm text-slate-600">
          <div className="flex items-center gap-2">
            <MapPin className="h-4 w-4 shrink-0 text-slate-400" />
            <span className="truncate">{event.venue}</span>
          </div>
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 shrink-0 text-slate-400" />
            <span>{formatDateTime(event.date)}</span>
          </div>
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 shrink-0 text-slate-400" />
            <span>{event.time}</span>
          </div>
          <div className="flex items-center justify-between pt-1">
            <span className="text-xs font-medium uppercase tracking-wide text-slate-400">Ticket Price</span>
            <span className="text-base font-bold text-slate-900">{formatCurrency(event.price)}</span>
          </div>
        </div>
      </div>

      <div className="mt-5 flex items-center gap-2.5">
        <Link
          to={`/events/${encodeURIComponent(event.id)}`}
          className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-center text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
        >
          Event Details
        </Link>
        {canBook ? (
          <Link
            to={`/events/${encodeURIComponent(event.id)}`}
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-brand-600 px-3 py-2 text-center text-sm font-semibold text-white transition hover:bg-brand-700"
          >
            <Ticket className="h-4 w-4" />
            Book Tickets
          </Link>
        ) : (
          <button
            type="button"
            disabled
            className="inline-flex flex-1 cursor-not-allowed items-center justify-center gap-1.5 rounded-lg bg-slate-200 px-3 py-2 text-sm font-semibold text-slate-500"
          >
            {soldOut ? 'Sold Out' : 'Unavailable'}
          </button>
        )}
      </div>
    </article>
  );
};
