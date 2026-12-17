import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { authService } from '../services/authService';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('portal_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState(Boolean(localStorage.getItem('access_token')));

  const saveSession = useCallback((tokens, userObj) => {
    if (tokens?.access) localStorage.setItem('access_token', tokens.access);
    if (tokens?.refresh) localStorage.setItem('refresh_token', tokens.refresh);
    if (userObj) {
      localStorage.setItem('portal_user', JSON.stringify(userObj));
      setUser(userObj);
    }
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem('access_token');
    localStorage.removeItem('refresh_token');
    localStorage.removeItem('portal_user');
    setUser(null);
  }, []);

  const refreshProfile = useCallback(async () => {
    if (!localStorage.getItem('access_token')) {
      setLoading(false);
      return;
    }
    try {
      const profile = await authService.getProfile();
      localStorage.setItem('portal_user', JSON.stringify(profile));
      setUser(profile);
    } catch {
      logout();
    } finally {
      setLoading(false);
    }
  }, [logout]);

  useEffect(() => {
    refreshProfile();
  }, [refreshProfile]);

  const value = {
    user,
    loading,
    isAuthenticated: Boolean(user && localStorage.getItem('access_token')),
    isAdmin: Boolean(user && user.role === 'ADMIN'),
    isStudent: Boolean(user && user.role === 'STUDENT'),
    saveSession,
    setUser: (updated) => {
      localStorage.setItem('portal_user', JSON.stringify(updated));
      setUser(updated);
    },
    logout,
    refreshProfile,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
