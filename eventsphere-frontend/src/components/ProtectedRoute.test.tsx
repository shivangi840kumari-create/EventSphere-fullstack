import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider } from '../context/AuthContext';
import { ProtectedRoute } from './ProtectedRoute';

function renderRoute(session?: { id: string; fullName: string; email: string; role: 'USER' | 'ADMIN'; token: string }, requireAdmin = false) {
  if (session) localStorage.setItem('eventsphere_auth_session', JSON.stringify(session));
  return render(
    <AuthProvider>
      <MemoryRouter initialEntries={['/private']}>
        <Routes>
          <Route path="/private" element={<ProtectedRoute requireAdmin={requireAdmin}><h1>Protected content</h1></ProtectedRoute>} />
          <Route path="/login" element={<h1>Login page</h1>} />
          <Route path="/" element={<h1>Home page</h1>} />
        </Routes>
      </MemoryRouter>
    </AuthProvider>
  );
}

describe('ProtectedRoute', () => {
  it('redirects unauthenticated visitors to login', () => {
    renderRoute();
    expect(screen.getByRole('heading', { name: 'Login page' })).toBeInTheDocument();
  });

  it('allows a signed-in user to access user routes', () => {
    renderRoute({ id: 'u1', fullName: 'A User', email: 'user@example.com', role: 'USER', token: 'token' });
    expect(screen.getByRole('heading', { name: 'Protected content' })).toBeInTheDocument();
  });

  it('redirects a regular user away from admin routes', () => {
    renderRoute({ id: 'u1', fullName: 'A User', email: 'user@example.com', role: 'USER', token: 'token' }, true);
    expect(screen.getByRole('heading', { name: 'Home page' })).toBeInTheDocument();
  });

  it('allows an administrator to access admin routes', () => {
    renderRoute({ id: 'a1', fullName: 'Admin', email: 'admin@example.com', role: 'ADMIN', token: 'token' }, true);
    expect(screen.getByRole('heading', { name: 'Protected content' })).toBeInTheDocument();
  });
});
