import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import api from '../services/api';

const AuthContext = createContext(null);

const clearRoleCaches = () => {
  try {
    localStorage.removeItem('cache_admin_stats');
    localStorage.removeItem('cache_admin_audit_logs');
    localStorage.removeItem('cache_manager_stats');
  } catch {}
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('user_info');
      if (saved && saved !== 'undefined' && saved !== 'null') {
        return JSON.parse(saved);
      }
    } catch (err) {
      console.error("Error parsing user_info from localStorage", err);
      localStorage.removeItem('user_info');
    }
    return null;
  });
  
  const [token, setToken] = useState(() => {
    const t = localStorage.getItem('access_token');
    return (t && t !== 'undefined' && t !== 'null') ? t : null;
  });
  
  // Instant UI load: If saved session exists, open app immediately (<0.05s)
  const [loading, setLoading] = useState(() => {
    try {
      const savedUser = localStorage.getItem('user_info');
      const savedToken = localStorage.getItem('access_token');
      return !(savedUser && savedToken && savedUser !== 'null' && savedToken !== 'null');
    } catch {
      return true;
    }
  });

  const justLoggedInRef = useRef(false);

  useEffect(() => {
    const verifyUser = async () => {
      if (justLoggedInRef.current) {
        justLoggedInRef.current = false;
        setLoading(false);
        return;
      }
      if (token) {
        try {
          const res = await api.get('/auth/me');
          if (res.data && res.data.user) {
            setUser(res.data.user);
            localStorage.setItem('user_info', JSON.stringify(res.data.user));
          }
        } catch (err) {
          console.error("Session verification failed", err);
          if (err.response && err.response.status === 401) {
            logout();
          }
        }
      }
      setLoading(false);
    };
    verifyUser();
  }, [token]);

  const login = async (email, password) => {
    clearRoleCaches();
    const res = await api.post('/auth/login', { email, password });
    const { access_token, user: userData } = res.data;
    justLoggedInRef.current = true;
    localStorage.setItem('access_token', access_token);
    localStorage.setItem('user_info', JSON.stringify(userData));
    setToken(access_token);
    setUser(userData);
    setLoading(false);
    return userData;
  };

  const logout = () => {
    justLoggedInRef.current = false;
    setToken(null);
    setUser(null);
    localStorage.removeItem('access_token');
    localStorage.removeItem('user_info');
    clearRoleCaches();
  };

  return (
    <AuthContext.Provider value={{ user, token, loading, login, logout, setUser }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
