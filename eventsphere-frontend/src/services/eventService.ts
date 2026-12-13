import { EventCategory, EventFormInput, EventItem, EventSearchFilters } from '../types';
import { createApiClient, extractApiErrorMessage } from './apiClient';

const VALID_CATEGORIES: EventCategory[] = ['Concert', 'Conference', 'Sports', 'Theatre'];

function normalizeCategory(raw?: string): EventCategory {
  if (!raw) return 'Conference';
  const matched = VALID_CATEGORIES.find((c) => c.toLowerCase() === raw.trim().toLowerCase());
  return matched || 'Conference';
}

export function normalizeEvent(raw: Record<string, unknown>): EventItem {
  const id = String(raw.id ?? raw.eventId ?? '');
  const eventCode = String(raw.eventCode ?? raw.code ?? id);
  const availableSeats = Number(raw.availableSeats ?? raw.seatsAvailable ?? 0);
  const totalSeats = Number(raw.totalSeats ?? raw.capacity ?? Math.max(availableSeats, 0));

  return {
    id,
    eventCode,
    name: String(raw.name ?? raw.title ?? 'Untitled Event'),
    description: String(raw.description ?? ''),
    venue: String(raw.venue ?? raw.location ?? 'TBA'),
    category: normalizeCategory(String(raw.category ?? '')),
    date: String(raw.date ?? raw.eventDate ?? '').slice(0, 10),
    time: String(raw.time ?? raw.eventTime ?? '18:00').slice(0, 5),
    price: Number(raw.price ?? raw.ticketPrice ?? 0),
    totalSeats: Number.isFinite(totalSeats) ? totalSeats : 0,
    availableSeats: Number.isFinite(availableSeats) ? availableSeats : 0,
    featured: Boolean(raw.featured ?? raw.isFeatured ?? false),
    imageUrl: typeof raw.imageUrl === 'string' && raw.imageUrl.trim() ? raw.imageUrl.trim() : undefined,
  };
}

function extractEventArray(payload: unknown): Record<string, unknown>[] {
  if (Array.isArray(payload)) return payload as Record<string, unknown>[];
  if (payload && typeof payload === 'object') {
    const obj = payload as Record<string, unknown>;
    if (Array.isArray(obj.data)) return obj.data as Record<string, unknown>[];
    if (Array.isArray(obj.events)) return obj.events as Record<string, unknown>[];
    if (Array.isArray(obj.content)) return obj.content as Record<string, unknown>[];
  }
  return [];
}

export async function fetchAllEvents(): Promise<EventItem[]> {
  try {
    const client = createApiClient();
    const response = await client.get('/api/events');
    return extractEventArray(response.data).map(normalizeEvent);
  } catch (err) {
    throw new Error(extractApiErrorMessage(err, 'Failed to load events from server.'));
  }
}

export async function searchEvents(filters: EventSearchFilters): Promise<EventItem[]> {
  try {
    const client = createApiClient();
    const params: Record<string, string | number> = {};
    if (filters.name?.trim()) params.name = filters.name.trim();
    if (filters.venue?.trim()) params.venue = filters.venue.trim();
    if (filters.category) params.category = filters.category;
    if (filters.startDate) params.startDate = filters.startDate;
    if (filters.endDate) params.endDate = filters.endDate;
    if (filters.minPrice !== '' && filters.minPrice !== undefined) params.minPrice = filters.minPrice;
    if (filters.maxPrice !== '' && filters.maxPrice !== undefined) params.maxPrice = filters.maxPrice;

    const response = await client.get('/api/events/search', { params });
    return extractEventArray(response.data).map(normalizeEvent);
  } catch (err) {
    throw new Error(extractApiErrorMessage(err, 'Failed to search events.'));
  }
}

export async function createEvent(input: EventFormInput): Promise<EventItem> {
  try {
    const client = createApiClient();
    const response = await client.post('/api/events', input);
    const data = response.data && typeof response.data === 'object' && 'data' in response.data
      ? (response.data as { data: Record<string, unknown> }).data
      : (response.data as Record<string, unknown>);
    return normalizeEvent(data || { ...input, id: `evt-${Date.now()}` });
  } catch (err) {
    throw new Error(extractApiErrorMessage(err, 'Failed to create event.'));
  }
}

export async function updateEvent(eventId: string, input: EventFormInput): Promise<EventItem> {
  try {
    const client = createApiClient();
    const response = await client.put(`/api/events/${encodeURIComponent(eventId)}`, input);
    const data = response.data && typeof response.data === 'object' && 'data' in response.data
      ? (response.data as { data: Record<string, unknown> }).data
      : (response.data as Record<string, unknown>);
    return normalizeEvent(data || { ...input, id: eventId });
  } catch (err) {
    throw new Error(extractApiErrorMessage(err, 'Failed to update event.'));
  }
}

export async function deleteEvent(eventId: string): Promise<void> {
  try {
    const client = createApiClient();
    await client.delete(`/api/events/${encodeURIComponent(eventId)}`);
  } catch (err) {
    throw new Error(extractApiErrorMessage(err, 'Failed to delete event.'));
  }
}

export async function addEventSeats(eventId: string, seatsToAdd: number): Promise<EventItem | null> {
  try {
    const client = createApiClient();
    const response = await client.post(`/api/events/${encodeURIComponent(eventId)}/add-seats`, {
      seats: seatsToAdd,
      additionalSeats: seatsToAdd,
    });
    if (response.data && typeof response.data === 'object') {
      const raw = 'data' in response.data && response.data.data && typeof response.data.data === 'object'
        ? (response.data.data as Record<string, unknown>)
        : (response.data as Record<string, unknown>);
      if (raw.id || raw.availableSeats !== undefined || raw.seatsAvailable !== undefined) {
        return normalizeEvent({ id: eventId, ...raw });
      }
    }
    return null;
  } catch (err) {
    throw new Error(extractApiErrorMessage(err, 'Failed to add seats to event.'));
  }
}
