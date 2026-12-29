import React, { createContext, useContext, useState } from 'react';
import { localSession } from './client';

const AuthContext = createContext(null);
export function AuthProvider({ children }) {
  const [isAuthenticated, setAuthenticated] = useState(localSession.get);
  const login = (email, password) => { localSession.login(email, password); setAuthenticated(true); };
  const logout = () => { localSession.logout(); setAuthenticated(false); window.location.assign('/login'); };
  return <AuthContext.Provider value={{ isAuthenticated, login, logout, isLoadingAuth: false, isLoadingPublicSettings: false, authChecked: true, authError: null, checkUserAuth: () => setAuthenticated(localSession.get()), navigateToLogin: () => window.location.assign('/login') }}>{children}</AuthContext.Provider>;
}
export function useAuth() { return useContext(AuthContext); }
