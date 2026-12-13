import { AdminDashboardStats, BookingItem, EventItem } from '../types';
import { normalizeEvent } from './eventService';
import { normalizeBooking } from './bookingService';
import { createApiClient, extractApiErrorMessage } from './apiClient';

export async function fetchAdminStats(): Promise<AdminDashboardStats> {
  try {
    const response = await createApiClient().get('/api/admin/stats');
    const raw = (response.data?.data ?? response.data) as Partial<AdminDashboardStats>;
    return {
      totalEvents: Number(raw.totalEvents ?? 0),
      totalBookings: Number(raw.totalBookings ?? 0),
      confirmedBookings: Number(raw.confirmedBookings ?? 0),
      cancelledBookings: Number(raw.cancelledBookings ?? 0),
      totalAvailableSeats: Number(raw.totalAvailableSeats ?? 0),
      revenue: Number(raw.revenue ?? 0),
    };
  } catch (err) {
    throw new Error(extractApiErrorMessage(err, 'Failed to load admin statistics.'));
  }
}

export async function fetchAdminBookings(): Promise<BookingItem[]> {
  try {
    const response = await createApiClient().get('/api/admin/bookings');
    const rows = response.data?.data ?? response.data?.bookings ?? [];
    return Array.isArray(rows) ? rows.map((row: Record<string, unknown>) => normalizeBooking(row)) : [];
  } catch (err) {
    throw new Error(extractApiErrorMessage(err, 'Failed to load admin bookings.'));
  }
}

export async function fetchAdminEvents(): Promise<EventItem[]> {
  try {
    const response = await createApiClient().get('/api/admin/events');
    const rows = response.data?.data ?? response.data?.events ?? [];
    return Array.isArray(rows) ? rows.map((row: Record<string, unknown>) => normalizeEvent(row)) : [];
  } catch (err) {
    throw new Error(extractApiErrorMessage(err, 'Failed to load admin events.'));
  }
}
