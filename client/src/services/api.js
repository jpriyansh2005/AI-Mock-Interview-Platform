import axios from 'axios';
import { STORAGE_KEYS } from '../constants';

/**
 * Configured Axios instance.
 * Base URL proxied through Vite dev server → Express backend.
 */
const api = axios.create({
  baseURL: '/api',
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 15000,
});

// ── Request Interceptor ──
// Attaches JWT token to every outgoing request if available.
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem(STORAGE_KEYS.TOKEN);
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// ── Response Interceptor ──
// Handles global error cases (e.g. 401 token expiry).
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Token expired or invalid — clear storage
      localStorage.removeItem(STORAGE_KEYS.TOKEN);
      localStorage.removeItem(STORAGE_KEYS.USER);
      
      const publicPaths = ['/', '/login', '/signup', '/forgot-password', '/reset-password'];
      const currentPath = window.location.pathname;
      
      // Redirect to login if on a protected route, preserving the target URL
      if (!publicPaths.includes(currentPath)) {
        const redirectUrl = encodeURIComponent(currentPath + window.location.search);
        window.location.href = `/login?redirect=${redirectUrl}`;
      }
    }
    return Promise.reject(error);
  }
);

export default api;
