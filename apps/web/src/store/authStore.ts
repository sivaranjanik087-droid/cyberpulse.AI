import React, { createContext, useContext, useState, useCallback, type ReactNode } from 'react';

interface User {
  id: string;
  email: string;
  name: string;
  role: string;
  status: string;
  organizationId: string;
}

interface AuthContextType {
  user: User | null;
  token: string | null;
  refreshToken: string | null;
  isAuthenticated: boolean;
  setAuth: (user: User, token: string, refreshToken: string) => void;
  clearAuth: () => void;
}

const AuthContext = createContext<AuthContextType>({
  user: null, token: null, refreshToken: null, isAuthenticated: false,
  setAuth: () => {}, clearAuth: () => {},
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const stored = typeof window !== 'undefined' ? localStorage.getItem('cyberpulse_auth') : null;
  const initial = stored ? JSON.parse(stored) : null;

  const [state, setState] = useState<AuthContextType>({
    user: initial?.user || null,
    token: initial?.token || null,
    refreshToken: initial?.refreshToken || null,
    isAuthenticated: !!initial?.token,
    setAuth: () => {},
    clearAuth: () => {},
  });

  const setAuth = useCallback((user: User, token: string, refreshToken: string) => {
    localStorage.setItem('cyberpulse_auth', JSON.stringify({ user, token, refreshToken }));
    setState(prev => ({ ...prev, user, token, refreshToken, isAuthenticated: true }));
  }, []);

  const clearAuth = useCallback(() => {
    localStorage.removeItem('cyberpulse_auth');
    setState(prev => ({ ...prev, user: null, token: null, refreshToken: null, isAuthenticated: false }));
  }, []);

  return React.createElement(AuthContext.Provider, { value: { ...state, setAuth, clearAuth } }, children);
}

export const useAuth = () => useContext(AuthContext);
