import React, { createContext, useContext, useState, useEffect } from 'react';
import api from '../utils/api';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('assetnest_user');
    return saved ? JSON.parse(saved) : null;
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('assetnest_token');
    if (token) {
      api.get('/auth/me').then(res => {
        setUser(res.data.user);
        localStorage.setItem('assetnest_user', JSON.stringify(res.data.user));
      }).catch(() => {
        localStorage.removeItem('assetnest_token');
        localStorage.removeItem('assetnest_user');
        setUser(null);
      }).finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, []);

  const login = async (email, password) => {
    const res = await api.post('/auth/login', { email, password });
    localStorage.setItem('assetnest_token', res.data.token);
    localStorage.setItem('assetnest_user', JSON.stringify(res.data.user));
    setUser(res.data.user);
    return res.data.user;
  };

  const logout = () => {
    localStorage.removeItem('assetnest_token');
    localStorage.removeItem('assetnest_user');
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{
      user, login, logout, loading,
      isAdmin: user?.role === 'admin',
      isEmployee: user?.role === 'employee',
      isItStaff: user?.role === 'it_staff'
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
