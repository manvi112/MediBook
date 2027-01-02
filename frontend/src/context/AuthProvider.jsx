import { useCallback, useEffect, useState } from 'react';
import { AuthContext } from './AuthContext';
import * as authApi from '../api/auth';

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);

  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    authApi
      .getMe()
      .then((data) => {
        if (!cancelled) setUser(data.user);
      })
      .catch(() => {
        if (!cancelled) setUser(null);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const login = useCallback(async (credentials) => {
    const data = await authApi.login(credentials);
    setUser(data.user);
    return data.user;
  }, []);

  // Patient signup signs you in as a side effect, but the endpoint returns only a
  // message, so we ask /me for the user it just created.
  const signupPatient = useCallback(async (payload) => {
    await authApi.signupPatient(payload);
    const data = await authApi.getMe();
    setUser(data.user);
    return data.user;
  }, []);

  const signupDoctor = useCallback(async (payload) => {
    await authApi.signupDoctor(payload);
    const data = await authApi.getMe();
    setUser(data.user);
    return data.user;
  }, []);

  const logout = useCallback(async () => {
    try {
      await authApi.logout();
    } finally {
      setUser(null);
    }
  }, []);

  const value = {
    user,
    role: user?.role ?? null,
    isAuthenticated: Boolean(user),
    loading,
    login,
    signupPatient,
    signupDoctor,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
