import { useCallback, useEffect, useState } from 'react';
import { AdminDashboardStats, BookingItem, EventItem } from '../types';
import { fetchAdminBookings, fetchAdminEvents, fetchAdminStats } from '../services/adminService';

const EMPTY_STATS: AdminDashboardStats = {
  totalEvents: 0, totalBookings: 0, confirmedBookings: 0,
  cancelledBookings: 0, totalAvailableSeats: 0, revenue: 0,
};

export function useAdminStats(enabled: boolean, refreshKey: unknown) {
  const [stats, setStats] = useState<AdminDashboardStats>(EMPTY_STATS);
  const [bookings, setBookings] = useState<BookingItem[]>([]);
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadStats = useCallback(async () => {
    if (!enabled) {
      setStats(EMPTY_STATS); setBookings([]); setEvents([]); setError(null); setLoading(false); return;
    }
    setLoading(true); setError(null);
    try {
      const [nextStats, nextBookings, nextEvents] = await Promise.all([fetchAdminStats(), fetchAdminBookings(), fetchAdminEvents()]);
      setStats(nextStats);
      setBookings(nextBookings);
      setEvents(nextEvents);
    }
    catch (err) { setError(err instanceof Error ? err.message : 'Failed to load admin statistics.'); }
    finally { setLoading(false); }
  }, [enabled]);

  useEffect(() => { void loadStats(); }, [loadStats, refreshKey]);
  return { stats, bookings, events, loading, error, loadStats };
}
