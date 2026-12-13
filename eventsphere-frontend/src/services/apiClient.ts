import axios, { AxiosError, AxiosInstance } from 'axios';

const AUTH_STORAGE_KEY = 'eventsphere_auth_session';

export function getStoredToken(): string | null {
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { token?: string };
    return parsed.token || null;
  } catch {
    return null;
  }
}

export function createApiClient(): AxiosInstance {
  const baseURL = (import.meta.env.VITE_API_BASE_URL || '').trim();

  const client = axios.create({
    baseURL: baseURL || undefined,
    headers: {
      'Content-Type': 'application/json',
    },
    timeout: 15000,
  });

  client.interceptors.request.use((config) => {
    const token = getStoredToken();
    if (token) {
      config.headers = config.headers || {};
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  });

  return client;
}

export function extractApiErrorMessage(err: unknown, fallback = 'Request failed. Please try again.'): string {
  if (axios.isAxiosError(err)) {
    const axiosErr = err as AxiosError<{ message?: string; error?: string }>;
    if (!axiosErr.response) {
      const configuredBase = (import.meta.env.VITE_API_BASE_URL || '').trim();
      if (!configuredBase) {
        return 'Backend API URL (VITE_API_BASE_URL) is not configured. Set it in your .env file to connect to the backend.';
      }
      return `Unable to reach backend server at ${configuredBase}. Verify the server is running and CORS is enabled.`;
    }
    return (
      axiosErr.response.data?.message ||
      axiosErr.response.data?.error ||
      `Server responded with status ${axiosErr.response.status}.`
    );
  }
  if (err instanceof Error && err.message) {
    return err.message;
  }
  return fallback;
}
