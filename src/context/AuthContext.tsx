import React, { createContext, useContext, useState, useEffect } from 'react';
import { User, AuthState, Role } from '../types';

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  login: (userData: any) => void;
  logout: () => void;
  authLoading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);

  useEffect(() => {
    try {
      const savedUser = localStorage.getItem('user');
      const isLoggedIn = localStorage.getItem('isLoggedIn');
      if (savedUser && isLoggedIn === 'true') {
        setUser(JSON.parse(savedUser));
      }
    } catch (e) {
      console.error('Failed to parse stored user', e);
      localStorage.clear();
    } finally {
      setAuthLoading(false);
    }
  }, []);

  const login = (userData: any) => {
    const userObj: User = {
      name: userData.name,
      email: userData.email,
      role: userData.role,
      phone: userData.phone || '',
      employeeId: userData.employeeId || '',
      subject: userData.subject || '',
      department: userData.department || ''
    };
    setUser(userObj);
    localStorage.setItem('user', JSON.stringify(userObj));
    localStorage.setItem('isLoggedIn', 'true');
    localStorage.setItem('role', userObj.role);
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem('user');
    localStorage.removeItem('isLoggedIn');
    localStorage.removeItem('role');
    localStorage.removeItem('loginPopupSeen');
  };

  return (
    <AuthContext.Provider value={{ user, isAuthenticated: !!user, login, logout, authLoading }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
