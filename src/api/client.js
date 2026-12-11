import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;

if (!API_BASE_URL) {
  console.warn('VITE_API_BASE_URL is not configured. Check your .env file.');
}

const TOKEN_STORAGE_KEY = 'ascencia_auth_token';
const USER_STORAGE_KEY = 'ascencia_auth_user';

export const tokenStorage = {
  getToken() {
    return localStorage.getItem(TOKEN_STORAGE_KEY) || sessionStorage.getItem(TOKEN_STORAGE_KEY);
  },
  setToken(token, remember = true) {
    this.clear();
    const store = remember ? localStorage : sessionStorage;
    store.setItem(TOKEN_STORAGE_KEY, token);
  },
  getUser() {
    const raw = localStorage.getItem(USER_STORAGE_KEY) || sessionStorage.getItem(USER_STORAGE_KEY);
    if (!raw) return null;
    try {
      return JSON.parse(raw);
    } catch {
      return null;
    }
  },
  setUser(user, remember = true) {
    const hasLocal = Boolean(localStorage.getItem(TOKEN_STORAGE_KEY));
    const store = hasLocal || remember ? localStorage : sessionStorage;
    store.setItem(USER_STORAGE_KEY, JSON.stringify(user));
  },
  clear() {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    localStorage.removeItem(USER_STORAGE_KEY);
    sessionStorage.removeItem(TOKEN_STORAGE_KEY);
    sessionStorage.removeItem(USER_STORAGE_KEY);
  },
};

export function emitApiEvent(name, detail = {}) {
  window.dispatchEvent(new CustomEvent(name, { detail }));
}

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  },
  timeout: 15000,
});

apiClient.interceptors.request.use(
  (config) => {
    const token = tokenStorage.getToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const message = error.response?.data?.message;
    const requestUrl = error.config?.url || '';
    const isAuthRequest = requestUrl.includes('/login') || requestUrl.includes('/register');

    if (status === 401 && !isAuthRequest) {
      tokenStorage.clear();
      emitApiEvent('api:unauthorized', {
        message: message || 'Your session has expired. Please sign in again.',
      });
    } else if (status === 403) {
      emitApiEvent('api:error', {
        message: message || 'You do not have permission to perform this action.',
      });
    } else if (status === 422) {
      emitApiEvent('api:validation', {
        message: message || 'Please review the highlighted validation errors.',
      });
    } else if (status >= 500) {
      emitApiEvent('api:error', {
        message: message || 'A server error occurred. Please try again shortly.',
      });
    } else if (!error.response) {
      emitApiEvent('api:error', {
        message: 'Network error. Verify that the API server is running and reachable.',
      });
    }

    return Promise.reject(error);
  }
);

export default apiClient;
