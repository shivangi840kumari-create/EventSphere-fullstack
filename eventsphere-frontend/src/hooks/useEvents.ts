import { useCallback, useEffect, useState } from 'react';
import { EventFormInput, EventItem, EventSearchFilters } from '../types';
import {
  addEventSeats,
  createEvent,
  deleteEvent,
  fetchAllEvents,
  searchEvents,
  updateEvent,
} from '../services/eventService';

export function useEvents(enabled: boolean) {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [searching, setSearching] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const loadEvents = useCallback(async () => {
    if (!enabled) { setEvents([]); setLoading(false); setError(null); return; }
    setLoading(true);
    setError(null);
    try {
      const data = await fetchAllEvents();
      setEvents(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load events.');
    } finally {
      setLoading(false);
    }
  }, [enabled]);

  useEffect(() => { void loadEvents(); }, [loadEvents]);

  const runSearch = useCallback(async (filters: EventSearchFilters): Promise<EventItem[]> => {
    setSearching(true);
    setError(null);
    try {
      const results = await searchEvents(filters);
      return results;
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Search failed.';
      setError(msg);
      throw new Error(msg);
    } finally {
      setSearching(false);
    }
  }, []);

  const handleCreateEvent = useCallback(async (input: EventFormInput): Promise<EventItem> => {
    const created = await createEvent(input);
    setEvents((prev) => [created, ...prev]);
    return created;
  }, []);

  const handleUpdateEvent = useCallback(async (eventId: string, input: EventFormInput): Promise<EventItem> => {
    const updated = await updateEvent(eventId, input);
    setEvents((prev) => prev.map((ev) => (ev.id === eventId ? updated : ev)));
    return updated;
  }, []);

  const handleDeleteEvent = useCallback(async (eventId: string): Promise<void> => {
    await deleteEvent(eventId);
    setEvents((prev) => prev.filter((ev) => ev.id !== eventId));
  }, []);

  const handleAddSeats = useCallback(async (eventId: string, seatsToAdd: number): Promise<void> => {
    const serverUpdated = await addEventSeats(eventId, seatsToAdd);
    if (serverUpdated) {
      setEvents((prev) => prev.map((ev) => (ev.id === eventId ? { ...ev, ...serverUpdated } : ev)));
    } else {
      setEvents((prev) =>
        prev.map((ev) =>
          ev.id === eventId
            ? {
                ...ev,
                totalSeats: Math.max(ev.totalSeats, ev.availableSeats + seatsToAdd),
                availableSeats: ev.availableSeats + seatsToAdd,
              }
            : ev
        )
      );
    }
  }, []);

  const syncEventSeats = useCallback((eventId: string, newAvailableSeats: number) => {
    setEvents((prev) =>
      prev.map((ev) =>
        ev.id === eventId ? { ...ev, availableSeats: Math.max(0, newAvailableSeats) } : ev
      )
    );
  }, []);

  return {
    events,
    loading,
    searching,
    error,
    loadEvents,
    runSearch,
    handleCreateEvent,
    handleUpdateEvent,
    handleDeleteEvent,
    handleAddSeats,
    syncEventSeats,
  };
}
