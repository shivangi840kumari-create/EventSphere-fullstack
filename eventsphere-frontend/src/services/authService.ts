import { LoginPayload, RegisterPayload, UserRole, UserSession } from '../types';
import { createApiClient, extractApiErrorMessage } from './apiClient';

interface AuthApiResponse {
  id?: string | number;
  userId?: string | number;
  fullName?: string;
  name?: string;
  email?: string;
  role?: string;
  token?: string;
  accessToken?: string;
  jwt?: string;
  user?: {
    id?: string | number;
    fullName?: string;
    name?: string;
    email?: string;
    role?: string;
  };
}

function normalizeRole(role?: string): UserRole {
  return role?.toUpperCase() === 'ADMIN' ? 'ADMIN' : 'USER';
}

function normalizeAuthSession(data: AuthApiResponse, fallbackEmail: string): UserSession {
  const sourceUser = data.user || data;
  const token = data.token || data.accessToken || data.jwt || '';
  return {
    id: String(sourceUser.id ?? data.userId ?? `user-${Date.now()}`),
    fullName: sourceUser.fullName || sourceUser.name || fallbackEmail.split('@')[0],
    email: sourceUser.email || fallbackEmail,
    role: normalizeRole(sourceUser.role),
    token,
  };
}

export async function loginUser(payload: LoginPayload): Promise<UserSession> {
  try {
    const client = createApiClient();
    const response = await client.post<AuthApiResponse>('/api/auth/login', {
      email: payload.email.trim(),
      password: payload.password,
    });
    return normalizeAuthSession(response.data, payload.email.trim());
  } catch (err) {
    throw new Error(extractApiErrorMessage(err, 'Login failed. Check your credentials.'));
  }
}

export async function registerUser(payload: RegisterPayload): Promise<UserSession | null> {
  try {
    const client = createApiClient();
    const response = await client.post<AuthApiResponse>('/api/auth/register', {
      fullName: payload.fullName.trim(),
      email: payload.email.trim(),
      password: payload.password,
    });
    const token = response.data?.token || response.data?.accessToken || response.data?.jwt;
    if (token) {
      return normalizeAuthSession(response.data, payload.email.trim());
    }
    return null;
  } catch (err) {
    throw new Error(extractApiErrorMessage(err, 'Registration failed. Please check your details.'));
  }
}
