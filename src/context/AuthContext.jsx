import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { authApi } from '../api/endpoints';
import { tokenStorage } from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => tokenStorage.getUser());
  const [loading, setLoading] = useState(() => Boolean(tokenStorage.getToken()));

  const refreshUser = useCallback(async () => {
    const token = tokenStorage.getToken();
    if (!token) {
      setUser(null);
      setLoading(false);
      return null;
    }

    try {
      const response = await authApi.me();
      const fetchedUser = response.data.data;
      tokenStorage.setUser(fetchedUser);
      setUser(fetchedUser);
      return fetchedUser;
    } catch {
      tokenStorage.clear();
      setUser(null);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  useEffect(() => {
    const handleUnauthorized = () => {
      tokenStorage.clear();
      setUser(null);
      setLoading(false);
    };

    window.addEventListener('api:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('api:unauthorized', handleUnauthorized);
  }, []);

  const login = useCallback(async ({ email, password, remember = false }) => {
    const response = await authApi.login({ email, password, remember });
    const { user: loggedInUser, token } = response.data.data;
    tokenStorage.setToken(token, remember);
    tokenStorage.setUser(loggedInUser, remember);
    setUser(loggedInUser);
    return loggedInUser;
  }, []);

  const register = useCallback(async ({ name, email, password, password_confirmation }) => {
    const response = await authApi.register({ name, email, password, password_confirmation });
    const { user: registeredUser, token } = response.data.data;
    tokenStorage.setToken(token, true);
    tokenStorage.setUser(registeredUser, true);
    setUser(registeredUser);
    return registeredUser;
  }, []);

  const logout = useCallback(async () => {
    try {
      if (tokenStorage.getToken()) {
        await authApi.logout();
      }
    } catch {
      // Ignore network/token errors during logout cleanup
    } finally {
      tokenStorage.clear();
      setUser(null);
    }
  }, []);

  const value = {
    user,
    loading,
    isAuthenticated: Boolean(user && tokenStorage.getToken()),
    isAdmin: user?.role === 'ADMIN',
    isUser: user?.role === 'USER',
    login,
    register,
    logout,
    refreshUser,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
