import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api } from './api.js';

const AuthContext = createContext(null);

export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [state, setState] = useState({ status: 'loading', user: null });

  const setUser = useCallback((user) => setState({ status: 'ready', user }), []);

  const loadUser = useCallback(async () => {
    setState({ status: 'loading', user: null });
    try {
      setUser((await api('/auth/me')).user);
    } catch (error) {
      if (error.status === 401) setUser(null);
      else setState({ status: 'error', user: null, message: error.message });
    }
  }, [setUser]);

  useEffect(() => {
    loadUser();
  }, [loadUser]);

  const request = useCallback(
    async (path, options) => {
      try {
        return await api(path, options);
      } catch (error) {
        if (error.status === 401) setUser(null);
        throw error;
      }
    },
    [setUser],
  );

  const value = useMemo(
    () => ({ ...state, setUser, loadUser, request }),
    [state, setUser, loadUser, request],
  );
  return <AuthContext value={value}>{children}</AuthContext>;
}
