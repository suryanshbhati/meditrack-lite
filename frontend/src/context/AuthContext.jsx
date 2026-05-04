import {
  createContext, useContext, useState,
  useEffect, useRef, useCallback
} from 'react';
import api from '../api/axios';

const AuthContext = createContext(null);

// ✅ Normalize user object so _id always exists
// Login returns { id: "..." } but getMe returns { _id: "..." }
// We need _id to always be available for comparisons
const normalizeUser = (user) => {
  if (!user) return null;
  return {
    ...user,
    _id: user._id || user.id,   // ensure _id always exists
    id: user.id || user._id,  // ensure id always exists too
  };
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const refreshTimerRef = useRef(null);

  const clearRefreshTimer = () => {
    if (refreshTimerRef.current) {
      clearTimeout(refreshTimerRef.current);
      refreshTimerRef.current = null;
    }
  };

  const scheduleTokenRefresh = useCallback(() => {
    clearRefreshTimer();
    const FOURTEEN_MINUTES = 14 * 60 * 1000;
    refreshTimerRef.current = setTimeout(async () => {
      try {
        await api.post('/auth/refresh-token');
        scheduleTokenRefresh();
      } catch {
        setUser(null);
        clearRefreshTimer();
      }
    }, FOURTEEN_MINUTES);
  }, []);

  useEffect(() => {
    const checkAuth = async () => {
      try {
        const { data } = await api.get('/auth/me');
        setUser(normalizeUser(data.user));
        scheduleTokenRefresh();
      } catch {
        setUser(null);
        clearRefreshTimer();
      } finally {
        setLoading(false);
      }
    };
    checkAuth();
    return () => clearRefreshTimer();
  }, [scheduleTokenRefresh]);

  const login = async (email, password) => {
    const { data } = await api.post('/auth/login', { email, password });
    setUser(normalizeUser(data.user)); // ✅ normalized
    scheduleTokenRefresh();
    return data;
  };

  const register = async (userData) => {
    const { data } = await api.post('/auth/register', userData);

    if (data.user?.role === 'doctor') {
      // ✅ Doctor registered — no cookies set by backend
      // Do NOT set user state — just return data
      // Register.jsx will navigate to /login
      return data;
    }

    // Patient/Admin — cookies set, set user state normally
    setUser(normalizeUser(data.user));
    scheduleTokenRefresh();
    return data;
  };

  const logout = async () => {
    clearRefreshTimer();
    try { await api.post('/auth/logout'); } catch {}
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be inside AuthProvider');
  return ctx;
};