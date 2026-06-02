import { createContext, useContext, useState, useEffect } from 'react';
import { STORAGE_KEYS } from '../constants';
import authService from '../services/authService';

/**
 * AuthContext
 * Manages global user authentication state and session persistence.
 */
const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  // Derived state
  const isAuthenticated = Boolean(user);

  // Restore session on mount
  useEffect(() => {
    const restoreSession = async () => {
      const token = localStorage.getItem(STORAGE_KEYS.TOKEN);
      if (!token) {
        setIsLoading(false);
        return;
      }

      try {
        const data = await authService.getMe();
        setUser(data.user);
      } catch (error) {
        console.error('Session restoration failed:', error);
        // Clean up invalid session data
        localStorage.removeItem(STORAGE_KEYS.TOKEN);
        localStorage.removeItem(STORAGE_KEYS.USER);
      } finally {
        setIsLoading(false);
      }
    };

    restoreSession();
  }, []);

  /**
   * Log in user and persist credentials.
   * @param {Object} credentials - { email, password }
   */
  const login = async (credentials) => {
    setIsLoading(true);
    try {
      const data = await authService.login(credentials);
      localStorage.setItem(STORAGE_KEYS.TOKEN, data.token);
      localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(data.user));
      setUser(data.user);
      return data.user;
    } catch (error) {
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  /**
   * Sign up user and persist credentials.
   * @param {Object} data - { name, email, password }
   */
  const signup = async (data) => {
    setIsLoading(true);
    try {
      const resData = await authService.signup(data);
      localStorage.setItem(STORAGE_KEYS.TOKEN, resData.token);
      localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(resData.user));
      setUser(resData.user);
      return resData.user;
    } catch (error) {
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  /**
   * Log out user and clear storage.
   */
  const logout = () => {
    setUser(null);
    localStorage.removeItem(STORAGE_KEYS.TOKEN);
    localStorage.removeItem(STORAGE_KEYS.USER);
  };

  const value = {
    user,
    setUser,
    isAuthenticated,
    isLoading,
    setIsLoading,
    login,
    signup,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};

export default AuthContext;
