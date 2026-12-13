import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { LoginPage } from './LoginPage';
import { RegisterPage } from './RegisterPage';
import { useAuth } from '../context/AuthContext';

vi.mock('../context/AuthContext', () => ({ useAuth: vi.fn() }));

const mockedUseAuth = vi.mocked(useAuth);

describe('authentication pages', () => {
  beforeEach(() => vi.clearAllMocks());

  it('submits validated login credentials through the auth context', async () => {
    const login = vi.fn().mockResolvedValue({
      id: 'u1', fullName: 'Asha Rao', email: 'asha@example.com', role: 'USER', token: 'jwt',
    });
    mockedUseAuth.mockReturnValue({
      user: null, isAuthenticated: false, isAdmin: false, loading: false,
      login, register: vi.fn(), logout: vi.fn(),
    });

    const onNotify = vi.fn();
    render(<MemoryRouter><LoginPage onNotify={onNotify} /></MemoryRouter>);
    fireEvent.change(screen.getByLabelText(/email address/i), { target: { value: 'asha@example.com' } });
    fireEvent.change(screen.getByLabelText(/^password$/i), { target: { value: 'secret123' } });
    fireEvent.click(screen.getByRole('button', { name: /sign in/i }));

    await waitFor(() => expect(login).toHaveBeenCalledWith({ email: 'asha@example.com', password: 'secret123' }));
    expect(onNotify).toHaveBeenCalledWith('success', expect.stringContaining('Asha Rao'));
  });

  it('validates and submits registration through the auth context', async () => {
    const register = vi.fn().mockResolvedValue(null);
    mockedUseAuth.mockReturnValue({
      user: null, isAuthenticated: false, isAdmin: false, loading: false,
      login: vi.fn(), register, logout: vi.fn(),
    });

    const onNotify = vi.fn();
    render(<MemoryRouter><RegisterPage onNotify={onNotify} /></MemoryRouter>);
    fireEvent.change(screen.getByLabelText(/full name/i), { target: { value: 'Asha Rao' } });
    fireEvent.change(screen.getByLabelText(/email address/i), { target: { value: 'asha@example.com' } });
    fireEvent.change(screen.getByLabelText(/^password$/i), { target: { value: 'secret123' } });
    fireEvent.change(screen.getByLabelText(/^confirm password$/i), { target: { value: 'secret123' } });
    fireEvent.click(screen.getByRole('button', { name: /create account/i }));

    await waitFor(() => expect(register).toHaveBeenCalledWith({
      fullName: 'Asha Rao', email: 'asha@example.com', password: 'secret123', confirmPassword: 'secret123',
    }));
    expect(onNotify).toHaveBeenCalledWith('success', 'Registration successful! Please sign in.');
  });
});
