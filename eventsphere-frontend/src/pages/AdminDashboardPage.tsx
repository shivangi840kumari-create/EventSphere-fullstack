import React, { useMemo, useState } from 'react';
import { Pencil, Plus, PlusCircle, Search, Trash2, X } from 'lucide-react';
import { AdminDashboardStats, BookingItem, EventCategory, EventFormInput, EventItem } from '../types';
import { formatCurrency, formatDateTime, isUpcomingEvent } from '../utils/businessRules';
import { ConfirmModal } from '../components/ConfirmModal';

interface AdminDashboardPageProps {
  events: EventItem[];
  recentBookings: BookingItem[];
  stats: AdminDashboardStats;
  statsLoading: boolean;
  statsError: string | null;
  onCreateEvent: (input: EventFormInput) => Promise<EventItem>;
  onUpdateEvent: (eventId: string, input: EventFormInput) => Promise<EventItem>;
  onDeleteEvent: (eventId: string) => Promise<void>;
  onAddSeats: (eventId: string, seats: number) => Promise<void>;
  onNotify: (type: 'success' | 'error', message: string) => void;
}

const CATEGORIES: EventCategory[] = ['Concert', 'Conference', 'Sports', 'Theatre'];

const EMPTY_FORM: EventFormInput = {
  eventCode: '',
  name: '',
  description: '',
  venue: '',
  category: 'Concert',
  date: '',
  time: '19:00',
  price: 0,
  availableSeats: 50,
  featured: false,
};

export const AdminDashboardPage: React.FC<AdminDashboardPageProps> = ({
  events,
  recentBookings,
  stats: serverStats,
  statsLoading,
  statsError,
  onCreateEvent,
  onUpdateEvent,
  onDeleteEvent,
  onAddSeats,
  onNotify,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<EventItem | null>(null);
  const [formData, setFormData] = useState<EventFormInput>(EMPTY_FORM);
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [eventToDelete, setEventToDelete] = useState<EventItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  const [seatsEvent, setSeatsEvent] = useState<EventItem | null>(null);
  const [additionalSeatsInput, setAdditionalSeatsInput] = useState('10');
  const [seatsError, setSeatsError] = useState<string | null>(null);
  const [addingSeats, setAddingSeats] = useState(false);

  const stats = useMemo(() => {
    const now = new Date();
    const upcomingCount = events.filter((e) => isUpcomingEvent(e, now)).length;
    const totalAvailableSeats = events.reduce((acc, e) => acc + Math.max(0, e.availableSeats), 0);
    return {
      totalEvents: serverStats.totalEvents,
      upcomingCount,
      totalBookings: serverStats.totalBookings,
      confirmedBookings: serverStats.confirmedBookings,
      cancelledBookings: serverStats.cancelledBookings,
      totalAvailableSeats: serverStats.totalAvailableSeats ?? totalAvailableSeats,
      revenue: serverStats.revenue,
    };
  }, [events, serverStats]);

  const filteredEvents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return events;
    return events.filter(
      (e) =>
        e.name.toLowerCase().includes(q) ||
        e.eventCode.toLowerCase().includes(q) ||
        e.venue.toLowerCase().includes(q) ||
        e.category.toLowerCase().includes(q)
    );
  }, [events, searchQuery]);

  const openCreateForm = () => {
    setEditingEvent(null);
    setFormData(EMPTY_FORM);
    setFormError(null);
    setFormOpen(true);
  };

  const openEditForm = (ev: EventItem) => {
    setEditingEvent(ev);
    setFormData({
      eventCode: ev.eventCode,
      name: ev.name,
      description: ev.description,
      venue: ev.venue,
      category: ev.category,
      date: ev.date,
      time: ev.time,
      price: ev.price,
      availableSeats: ev.availableSeats,
      featured: Boolean(ev.featured),
      imageUrl: ev.imageUrl,
    });
    setFormError(null);
    setFormOpen(true);
  };

  const validateEventForm = (input: EventFormInput): string | null => {
    const trimmedCode = input.eventCode.trim();
    if (!trimmedCode) return 'Event code is required.';

    const duplicateCode = events.some(
      (e) =>
        e.eventCode.trim().toLowerCase() === trimmedCode.toLowerCase() &&
        (!editingEvent || e.id !== editingEvent.id)
    );
    if (duplicateCode) {
      return `Event code "${trimmedCode}" already exists. Event codes must be unique.`;
    }

    if (!input.name.trim()) return 'Event name is required.';
    if (!input.venue.trim()) return 'Venue is required.';
    if (!input.date) return 'Event date is required.';
    if (!input.time) return 'Event time is required.';
    if (typeof input.price !== 'number' || !Number.isFinite(input.price) || input.price < 0) {
      return 'Ticket price must be 0 or greater.';
    }
    if (
      typeof input.availableSeats !== 'number' ||
      !Number.isInteger(input.availableSeats) ||
      input.availableSeats < 0
    ) {
      return 'Available seats must be a whole number (0 or greater).';
    }
    return null;
  };

  const handleSaveEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    const errMsg = validateEventForm(formData);
    if (errMsg) {
      setFormError(errMsg);
      return;
    }

    setFormError(null);
    setSubmitting(true);
    try {
      const payload: EventFormInput = {
        ...formData,
        eventCode: formData.eventCode.trim(),
        name: formData.name.trim(),
        venue: formData.venue.trim(),
      };
      if (editingEvent) {
        await onUpdateEvent(editingEvent.id, payload);
        onNotify('success', `Updated event "${payload.name}".`);
      } else {
        await onCreateEvent(payload);
        onNotify('success', `Created event "${payload.name}" (${payload.eventCode}).`);
      }
      setFormOpen(false);
      setEditingEvent(null);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to save event.';
      setFormError(msg);
      onNotify('error', msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!eventToDelete) return;
    setDeleting(true);
    try {
      await onDeleteEvent(eventToDelete.id);
      onNotify('success', `Deleted event "${eventToDelete.name}".`);
      setEventToDelete(null);
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Failed to delete event.');
    } finally {
      setDeleting(false);
    }
  };

  const openAddSeatsModal = (ev: EventItem) => {
    setSeatsEvent(ev);
    setAdditionalSeatsInput('10');
    setSeatsError(null);
  };

  const handleAddSeatsSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!seatsEvent) return;

    if (additionalSeatsInput.includes('.')) {
      setSeatsError('Additional seats must be a whole number.');
      return;
    }
    const num = Number(additionalSeatsInput);
    if (!Number.isFinite(num) || !Number.isInteger(num) || num < 1) {
      setSeatsError('Enter a valid whole number of seats (minimum 1).');
      return;
    }

    setSeatsError(null);
    setAddingSeats(true);
    try {
      await onAddSeats(seatsEvent.id, num);
      onNotify('success', `Added ${num} seat(s) to "${seatsEvent.name}".`);
      setSeatsEvent(null);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to add seats.';
      setSeatsError(msg);
      onNotify('error', msg);
    } finally {
      setAddingSeats(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-900">Admin Dashboard</h1>
          <p className="mt-1 text-sm text-slate-600">
            Manage events, ticket inventory, seats, and monitor booking activity.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateForm}
          className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700"
        >
          <Plus className="h-4 w-4" />
          Add Event
        </button>
      </div>

      {statsError && <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">{statsError}</p>}
      {statsLoading && <p className="text-xs text-slate-500">Refreshing dashboard statistics…</p>}

      {/* Dashboard Metrics */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-7">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-xs font-semibold uppercase text-slate-400">Total Events</p>
          <p className="mt-1 text-2xl font-extrabold text-slate-900">{stats.totalEvents}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-xs font-semibold uppercase text-slate-400">Upcoming</p>
          <p className="mt-1 text-2xl font-extrabold text-brand-600">{stats.upcomingCount}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-xs font-semibold uppercase text-slate-400">Available Seats</p>
          <p className="mt-1 text-2xl font-extrabold text-emerald-600">{stats.totalAvailableSeats}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-xs font-semibold uppercase text-slate-400">Total Bookings</p>
          <p className="mt-1 text-2xl font-extrabold text-slate-900">{stats.totalBookings}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-xs font-semibold uppercase text-slate-400">Confirmed</p>
          <p className="mt-1 text-2xl font-extrabold text-emerald-600">{stats.confirmedBookings}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-xs font-semibold uppercase text-slate-400">Cancelled</p>
          <p className="mt-1 text-2xl font-extrabold text-rose-600">{stats.cancelledBookings}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-xs font-semibold uppercase text-slate-400">Revenue</p>
          <p className="mt-1 text-xl font-extrabold text-slate-900">{formatCurrency(stats.revenue)}</p>
        </div>
      </div>

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-100 px-5 py-4">
          <h2 className="text-base font-bold text-slate-900">Recent Bookings</h2>
          <p className="mt-1 text-xs text-slate-500">Latest bookings across all users, including cancelled tickets.</p>
        </div>
        {recentBookings.length === 0 ? (
          <p className="px-5 py-8 text-center text-sm text-slate-500">No bookings have been recorded yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-100 text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-3 font-semibold">Event</th>
                  <th className="px-5 py-3 font-semibold">Tickets</th>
                  <th className="px-5 py-3 font-semibold">Total</th>
                  <th className="px-5 py-3 font-semibold">Booked</th>
                  <th className="px-5 py-3 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recentBookings.map((booking) => (
                  <tr key={booking.id}>
                    <td className="px-5 py-3">
                      <p className="font-semibold text-slate-800">{booking.eventName}</p>
                      <p className="text-xs text-slate-500">{booking.eventCode}</p>
                    </td>
                    <td className="px-5 py-3 text-slate-600">{booking.ticketsCount}</td>
                    <td className="px-5 py-3 font-semibold text-slate-800">{formatCurrency(booking.totalPrice)}</td>
                    <td className="px-5 py-3 text-slate-600">{formatDateTime(booking.bookedAt)}</td>
                    <td className="px-5 py-3">
                      <span className={booking.status === 'CONFIRMED' ? 'rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700' : 'rounded-full bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700'}>
                        {booking.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Create / Edit Event Modal */}
      {formOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[2px]">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <h2 className="text-lg font-bold text-slate-900">
                {editingEvent ? `Edit Event (${editingEvent.eventCode})` : 'Add New Event'}
              </h2>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEvent} className="mt-4 space-y-4">
              {formError && (
                <div className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-800">
                  {formError}
                </div>
              )}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="ev-code" className="block text-xs font-semibold uppercase text-slate-600">
                    Event Code *
                  </label>
                  <input
                    id="ev-code"
                    type="text"
                    required
                    value={formData.eventCode}
                    onChange={(e) => setFormData((prev) => ({ ...prev, eventCode: e.target.value }))}
                    placeholder="e.g. EVT-2026-01"
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>

                <div>
                  <label htmlFor="ev-category" className="block text-xs font-semibold uppercase text-slate-600">
                    Category *
                  </label>
                  <select
                    id="ev-category"
                    value={formData.category}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, category: e.target.value as EventCategory }))
                    }
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label htmlFor="ev-name" className="block text-xs font-semibold uppercase text-slate-600">
                    Event Name *
                  </label>
                  <input
                    id="ev-name"
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData((prev) => ({ ...prev, name: e.target.value }))}
                    placeholder="e.g. Global Tech Summit"
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label htmlFor="ev-venue" className="block text-xs font-semibold uppercase text-slate-600">
                    Venue *
                  </label>
                  <input
                    id="ev-venue"
                    type="text"
                    required
                    value={formData.venue}
                    onChange={(e) => setFormData((prev) => ({ ...prev, venue: e.target.value }))}
                    placeholder="e.g. Convention Hall A"
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>

                <div>
                  <label htmlFor="ev-date" className="block text-xs font-semibold uppercase text-slate-600">
                    Event Date *
                  </label>
                  <input
                    id="ev-date"
                    type="date"
                    required
                    value={formData.date}
                    onChange={(e) => setFormData((prev) => ({ ...prev, date: e.target.value }))}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>

                <div>
                  <label htmlFor="ev-time" className="block text-xs font-semibold uppercase text-slate-600">
                    Event Time *
                  </label>
                  <input
                    id="ev-time"
                    type="time"
                    required
                    value={formData.time}
                    onChange={(e) => setFormData((prev) => ({ ...prev, time: e.target.value }))}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>

                <div>
                  <label htmlFor="ev-price" className="block text-xs font-semibold uppercase text-slate-600">
                    Ticket Price ($) *
                  </label>
                  <input
                    id="ev-price"
                    type="number"
                    min="0"
                    step="0.01"
                    required
                    value={formData.price}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, price: Number(e.target.value) }))
                    }
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>

                <div>
                  <label htmlFor="ev-seats" className="block text-xs font-semibold uppercase text-slate-600">
                    Available Seats *
                  </label>
                  <input
                    id="ev-seats"
                    type="number"
                    min="0"
                    step="1"
                    required
                    value={formData.availableSeats}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, availableSeats: Number(e.target.value) }))
                    }
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label htmlFor="ev-desc" className="block text-xs font-semibold uppercase text-slate-600">
                    Description
                  </label>
                  <textarea
                    id="ev-desc"
                    rows={2}
                    value={formData.description}
                    onChange={(e) => setFormData((prev) => ({ ...prev, description: e.target.value }))}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="inline-flex items-center gap-2 text-sm font-medium text-slate-700">
                    <input
                      type="checkbox"
                      checked={Boolean(formData.featured)}
                      onChange={(e) => setFormData((prev) => ({ ...prev, featured: e.target.checked }))}
                      className="rounded border-slate-300 text-brand-600 focus:ring-brand-500"
                    />
                    Feature this event on the homepage
                  </label>
                </div>
              </div>

              <div className="flex justify-end gap-3 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => setFormOpen(false)}
                  disabled={submitting}
                  className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-lg bg-brand-600 px-5 py-2 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-60"
                >
                  {submitting ? 'Saving...' : editingEvent ? 'Update Event' : 'Create Event'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Events Management Table */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 p-4 sm:p-5">
          <h2 className="text-lg font-bold text-slate-900">All Events ({filteredEvents.length})</h2>
          <div className="relative w-full sm:w-72">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search code, name, venue..."
              className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm focus:border-brand-500 focus:outline-none"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
            <thead className="bg-slate-50 text-xs font-bold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3">Code</th>
                <th className="px-4 py-3">Event Name</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Venue</th>
                <th className="px-4 py-3">Date & Time</th>
                <th className="px-4 py-3">Price</th>
                <th className="px-4 py-3">Seats</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredEvents.map((ev) => (
                <tr key={ev.id} className="hover:bg-slate-50/70">
                  <td className="whitespace-nowrap px-4 py-3.5 font-mono text-xs font-semibold text-slate-700">
                    {ev.eventCode}
                  </td>
                  <td className="px-4 py-3.5 font-semibold text-slate-900">{ev.name}</td>
                  <td className="whitespace-nowrap px-4 py-3.5 text-slate-600">{ev.category}</td>
                  <td className="px-4 py-3.5 text-slate-600">{ev.venue}</td>
                  <td className="whitespace-nowrap px-4 py-3.5 text-slate-600">
                    {formatDateTime(ev.date, ev.time)}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3.5 font-semibold text-slate-900">
                    {formatCurrency(ev.price)}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3.5 font-bold text-slate-900">
                    {ev.availableSeats}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3.5 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => openAddSeatsModal(ev)}
                        title="Add Seats"
                        className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
                      >
                        <PlusCircle className="h-3.5 w-3.5" />
                        Seats
                      </button>
                      <button
                        type="button"
                        onClick={() => openEditForm(ev)}
                        title="Edit Event"
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => setEventToDelete(ev)}
                        title="Delete Event"
                        className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {filteredEvents.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-4 py-8 text-center text-sm text-slate-500">
                    No events match your search.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Seats Modal */}
      {seatsEvent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[2px]">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
            <h3 className="text-lg font-bold text-slate-900">Add Seats — {seatsEvent.name}</h3>
            <p className="mt-1 text-xs text-slate-500">
              Current available seats: <strong>{seatsEvent.availableSeats}</strong>
            </p>
            <form onSubmit={handleAddSeatsSubmit} className="mt-4 space-y-4">
              <div>
                <label htmlFor="additional-seats" className="block text-xs font-semibold uppercase text-slate-600">
                  Additional Seats to Add
                </label>
                <input
                  id="additional-seats"
                  type="number"
                  min={1}
                  step={1}
                  required
                  value={additionalSeatsInput}
                  onChange={(e) => setAdditionalSeatsInput(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold"
                />
                {seatsError && (
                  <p className="mt-1 text-xs font-medium text-rose-600">{seatsError}</p>
                )}
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setSeatsEvent(null)}
                  disabled={addingSeats}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={addingSeats}
                  className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                >
                  {addingSeats ? 'Adding...' : 'Add Seats'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Event Confirmation */}
      <ConfirmModal
        open={Boolean(eventToDelete)}
        title="Delete Event?"
        description={
          eventToDelete
            ? `Are you sure you want to permanently delete "${eventToDelete.name}" (${eventToDelete.eventCode})?`
            : ''
        }
        confirmLabel="Delete Event"
        danger
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setEventToDelete(null)}
      />
    </div>
  );
};
