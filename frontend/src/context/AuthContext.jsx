import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { authApi } from '../api/services';
import { tokenStorage } from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  const logout = useCallback(() => {
    tokenStorage.clear();
    setUser(null);
    navigate('/login', { replace: true });
  }, [navigate]);

  useEffect(() => {
    let active = true;
    async function restore() {
      if (!tokenStorage.get()) {
        setLoading(false);
        return;
      }
      try {
        const current = await authApi.me();
        if (active) setUser(current);
      } catch {
        if (active) {
          tokenStorage.clear();
          setUser(null);
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    restore();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    window.addEventListener('studyflow:unauthorized', logout);
    return () => window.removeEventListener('studyflow:unauthorized', logout);
  }, [logout]);

  const authenticate = useCallback(async (mode, payload) => {
    const result = await authApi[mode](payload);
    tokenStorage.set(result.token);
    setUser(result.user);
    navigate('/dashboard', { replace: true });
    return result.user;
  }, [navigate]);

  const refresh = useCallback(async () => {
    if (!tokenStorage.get()) return null;
    const current = await authApi.me();
    setUser(current);
    return current;
  }, []);

  const value = useMemo(
    () => ({ user, loading, login: (p) => authenticate('login', p), register: (p) => authenticate('register', p), logout, refresh }),
    [user, loading, authenticate, logout, refresh],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth precisa estar dentro de AuthProvider');
  return context;
}
