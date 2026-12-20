import { createContext, useContext, useMemo, useState } from 'react';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try { return JSON.parse(localStorage.getItem('bloodlink_user')); }
    catch { return null; }
  });
  const login = (token, profile) => {
    localStorage.setItem('bloodlink_token', token);
    localStorage.setItem('bloodlink_user', JSON.stringify(profile));
    setUser(profile);
  };
  const logout = () => {
    localStorage.removeItem('bloodlink_token');
    localStorage.removeItem('bloodlink_user');
    setUser(null);
  };
  const value = useMemo(() => ({ user, login, logout }), [user]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
