/**
 * Application-wide constants.
 */

export const APP_NAME = 'AI Mock Interview Platform';
export const APP_VERSION = '1.0.0';

// API
export const API_BASE_URL = '/api';

// Interview types
export const INTERVIEW_TYPES = {
  TECHNICAL: 'technical',
  HR: 'hr',
};

// Interview status
export const INTERVIEW_STATUS = {
  PENDING: 'pending',
  IN_PROGRESS: 'in-progress',
  COMPLETED: 'completed',
  CANCELLED: 'cancelled',
};

// Local storage keys
export const STORAGE_KEYS = {
  TOKEN: 'aimip_token',
  USER: 'aimip_user',
};

// Route paths
export const ROUTES = {
  HOME: '/',
  LOGIN: '/login',
  SIGNUP: '/signup',
  DASHBOARD: '/dashboard',
  INTERVIEW_SETUP: '/interview/setup',
  INTERVIEW_ROOM: '/interview/room',
  REPORT: '/report/:id',
  NOT_FOUND: '*',
};
