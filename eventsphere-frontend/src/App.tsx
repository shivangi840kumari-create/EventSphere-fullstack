import React, { useCallback, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { useEvents } from './hooks/useEvents';
import { useBookings } from './hooks/useBookings';
import { useAdminStats } from './hooks/useAdminStats';
import { MainLayout } from './layouts/MainLayout';
import { ProtectedRoute } from './components/ProtectedRoute';
import { ToastMessage } from './components/ToastBanner';
import { HomePage } from './pages/HomePage';
import { ExploreEventsPage } from './pages/ExploreEventsPage';
import { EventDetailsPage } from './pages/EventDetailsPage';
import { MyBookingsPage } from './pages/MyBookingsPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';

const EventSphereRoutes: React.FC = () => {
  const { isAuthenticated, isAdmin } = useAuth();
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const addToast = useCallback((type: 'success' | 'error', text: string) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev, { id, type, text }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const {
    events,
    loading: loadingEvents,
    searching,
    error: eventsError,
    loadEvents,
    runSearch,
    handleCreateEvent,
    handleUpdateEvent,
    handleDeleteEvent,
    handleAddSeats,
    syncEventSeats,
  } = useEvents(isAuthenticated);

  const {
    bookings,
    loading: loadingBookings,
    error: bookingsError,
    createBooking,
    cancelBooking,
  } = useBookings(isAuthenticated && !isAdmin, events, syncEventSeats);
  const { stats: adminStats, bookings: adminBookings, events: adminEvents, loading: loadingAdminStats, error: adminStatsError } = useAdminStats(isAdmin, events);

  return (
    <MainLayout toasts={toasts} onDismissToast={dismissToast}>
      <Routes>
        <Route
          path="/"
          element={
            <HomePage
              events={events}
              loading={loadingEvents}
              error={eventsError}
              onRetry={loadEvents}
            />
          }
        />
        <Route
          path="/events"
          element={
            <ProtectedRoute>
              <ExploreEventsPage
                events={events}
                loadingEvents={loadingEvents}
                searching={searching}
                onSearch={runSearch}
              />
            </ProtectedRoute>
          }
        />
        <Route
          path="/events/:id"
          element={
            <ProtectedRoute>
              <EventDetailsPage
                events={events}
                loading={loadingEvents}
                onBookTickets={createBooking}
                onNotify={addToast}
              />
            </ProtectedRoute>
          }
        />
        <Route path="/login" element={<LoginPage onNotify={addToast} />} />
        <Route path="/register" element={<RegisterPage onNotify={addToast} />} />

        <Route
          path="/my-bookings"
          element={
            <ProtectedRoute>
              {isAdmin ? (
                <Navigate to="/admin" replace />
              ) : (
                <MyBookingsPage
                  bookings={bookings}
                  loading={loadingBookings}
                  error={bookingsError}
                  onCancelBooking={cancelBooking}
                  onNotify={addToast}
                />
              )}
            </ProtectedRoute>
          }
        />

        <Route
          path="/admin"
          element={
            <ProtectedRoute requireAdmin>
              <AdminDashboardPage
                events={adminEvents}
                recentBookings={adminBookings}
                stats={adminStats}
                statsLoading={loadingAdminStats}
                statsError={adminStatsError}
                onCreateEvent={handleCreateEvent}
                onUpdateEvent={handleUpdateEvent}
                onDeleteEvent={handleDeleteEvent}
                onAddSeats={handleAddSeats}
                onNotify={addToast}
              />
            </ProtectedRoute>
          }
        />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </MainLayout>
  );
};

export const App: React.FC = () => {
  return (
    <BrowserRouter>
      <AuthProvider>
        <EventSphereRoutes />
      </AuthProvider>
    </BrowserRouter>
  );
};

export default App;
