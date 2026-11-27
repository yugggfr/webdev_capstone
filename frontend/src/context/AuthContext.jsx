import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import http, { getStoredToken, setStoredToken } from '../api/http.js';

const AuthContext = createContext(null);

export const getHomeRouteForRole = (role) => {
  if (role === 'admin') return '/admin';
  if (role === 'instructor') return '/instructor';
  if (role === 'student') return '/student';
  return '/login';
};

export const AuthProvider = ({ children }) => {
  const [token, setToken] = useState(() => getStoredToken());
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(() => Boolean(getStoredToken()));

  const logout = useCallback(() => {
    setStoredToken(null);
    setToken(null);
    setUser(null);
  }, []);

  useEffect(() => {
    let active = true;

    const restoreSession = async () => {
      if (!token) {
        if (active) {
          setUser(null);
          setLoading(false);
        }
        return;
      }

      try {
        setLoading(true);
        const data = await http.get('/auth/me');
        if (active) {
          setUser(data.user);
        }
      } catch {
        if (active) {
          logout();
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    restoreSession();

    return () => {
      active = false;
    };
  }, [token, logout]);

  const login = async (email, password) => {
    const data = await http.post('/auth/login', { email, password });
    setStoredToken(data.token);
    setToken(data.token);
    setUser(data.user);
    return data.user;
  };

  const register = async ({ name, email, password, role }) => {
    const data = await http.post('/auth/register', {
      name,
      email,
      password,
      role
    });
    setStoredToken(data.token);
    setToken(data.token);
    setUser(data.user);
    return data.user;
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        isAuthenticated: Boolean(user && token),
        login,
        register,
        logout
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
