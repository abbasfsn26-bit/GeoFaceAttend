import axios, { AxiosInstance } from 'axios';
import { tokenStorage } from './tokenStorage';

const BASE_URL = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:8000';

const apiClient: AxiosInstance = axios.create({
  baseURL: BASE_URL,
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' },
});

// Attach access token to every request
apiClient.interceptors.request.use(async config => {
  const token = await tokenStorage.getAccess();
  if (token) config.headers.Authorization = `JWT ${token}`;
  return config;
});

// Refresh queue — same pattern as admin panel
let isRefreshing = false;
let queue: Array<{
  resolve: (token: string) => void;
  reject: (err: unknown) => void;
}> = [];

function processQueue(error: unknown, token: string | null) {
  queue.forEach(({ resolve, reject }) => (error ? reject(error) : resolve(token!)));
  queue = [];
}

apiClient.interceptors.response.use(
  res => res,
  async error => {
    const original = error.config;

    if (error.response?.status !== 401 || original._retry) {
      return Promise.reject(error);
    }

    if (original.url?.includes('/auth/token/refresh/')) {
      await tokenStorage.clear();
      // Signal auth context to logout
      authEventEmitter.emit('logout');
      return Promise.reject(error);
    }

    if (isRefreshing) {
      return new Promise((resolve, reject) => {
        queue.push({ resolve, reject });
      }).then(token => {
        original.headers.Authorization = `JWT ${token}`;
        return apiClient(original);
      });
    }

    original._retry = true;
    isRefreshing = true;

    const refresh = await tokenStorage.getRefresh();

    if (!refresh) {
      await tokenStorage.clear();
      authEventEmitter.emit('logout');
      return Promise.reject(error);
    }

    try {
      const { data } = await axios.post(`${BASE_URL}/api/v1/auth/token/refresh/`, { refresh });

      await tokenStorage.setTokens(data.access, data.refresh ?? refresh);
      processQueue(null, data.access);

      original.headers.Authorization = `JWT ${data.access}`;
      return apiClient(original);
    } catch (refreshError) {
      processQueue(refreshError, null);
      await tokenStorage.clear();
      authEventEmitter.emit('logout');
      return Promise.reject(refreshError);
    } finally {
      isRefreshing = false;
    }
  }
);

// Simple event emitter for logout signal
// Avoids circular dependency with AuthContext
class AuthEventEmitter {
  private listeners: Record<string, Array<() => void>> = {};

  on(event: string, fn: () => void) {
    if (!this.listeners[event]) this.listeners[event] = [];
    this.listeners[event].push(fn);
    return () => this.off(event, fn);
  }

  off(event: string, fn: () => void) {
    this.listeners[event] = (this.listeners[event] ?? []).filter(l => l !== fn);
  }

  emit(event: string) {
    (this.listeners[event] ?? []).forEach(fn => fn());
  }
}

export const authEventEmitter = new AuthEventEmitter();
export default apiClient;
