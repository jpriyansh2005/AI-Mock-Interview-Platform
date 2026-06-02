import api from './api';

/**
 * Authentication Service
 * Handles API communication for all user auth endpoints.
 */
const authService = {
  /**
   * Log in user using email and password.
   * @param {Object} credentials - { email, password }
   * @returns {Promise<Object>} - { token, user }
   */
  login: async (credentials) => {
    const response = await api.post('/auth/login', credentials);
    return response.data.data;
  },

  /**
   * Register a new user.
   * @param {Object} data - { name, email, password }
   * @returns {Promise<Object>} - { token, user }
   */
  signup: async (data) => {
    const response = await api.post('/auth/register', data);
    return response.data.data;
  },

  /**
   * Fetch currently authenticated user details.
   * @returns {Promise<Object>} - { user }
   */
  getMe: async () => {
    const response = await api.get('/auth/me');
    return response.data.data;
  },

  /**
   * Request a password reset link.
   * @param {string} email
   * @returns {Promise<Object>}
   */
  forgotPassword: async (email) => {
    const response = await api.post('/auth/forgot-password', { email });
    return response.data;
  },

  /**
   * Validate a password reset token.
   * @param {string} token
   * @returns {Promise<Object>}
   */
  validateResetToken: async (token) => {
    const response = await api.get(`/auth/validate-reset-token?token=${token}`);
    return response.data;
  },

  /**
   * Complete password reset.
   * @param {Object} data - { token, password, confirmPassword }
   * @returns {Promise<Object>}
   */
  resetPassword: async (data) => {
    const response = await api.post('/auth/reset-password', data);
    return response.data;
  },
};

export default authService;
