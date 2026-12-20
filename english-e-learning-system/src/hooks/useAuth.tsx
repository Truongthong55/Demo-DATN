import React, { createContext, useContext, useState, useEffect } from 'react';
import { authService } from '../services/authService.ts';
import { Role, User } from '../types/index.ts';

interface AuthContextType {
  user: User | null;
  token: string | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<User>;
  register: (email: string, password: string, fullName: string, role?: Role) => Promise<User>;
  logout: () => void;
  getDashboardRoute: (role?: Role) => string;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(() => {
    const saved = localStorage.getItem('elearning_user');
    return saved ? JSON.parse(saved) : null;
  });
  const [token, setToken] = useState<string | null>(() => {
    return localStorage.getItem('elearning_token');
  });
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    const checkAuth = async () => {
      if (token) {
        try {
          const res = await authService.getMe();
          if (res.success && res.data) {
            setUser(res.data);
            localStorage.setItem('elearning_user', JSON.stringify(res.data));
          }
        } catch (err) {
          console.warn('Session verification failed, logging out');
          logout();
        }
      }
      setLoading(false);
    };

    checkAuth();
  }, [token]);

  const login = async (email: string, password: string): Promise<User> => {
    const res = await authService.login({ email, password });
    if (res.success && res.data) {
      const { user: loggedInUser, token: authToken } = res.data;
      setUser(loggedInUser);
      setToken(authToken);
      localStorage.setItem('elearning_token', authToken);
      localStorage.setItem('elearning_user', JSON.stringify(loggedInUser));
      return loggedInUser;
    }
    throw new Error(res.message || 'Đăng nhập thất bại.');
  };

  const register = async (
    email: string,
    password: string,
    fullName: string,
    role: Role = 'STUDENT'
  ): Promise<User> => {
    const res = await authService.register({ email, password, fullName, role });
    if (res.success && res.data) {
      const { user: newUser, token: authToken } = res.data;
      setUser(newUser);
      setToken(authToken);
      localStorage.setItem('elearning_token', authToken);
      localStorage.setItem('elearning_user', JSON.stringify(newUser));
      return newUser;
    }
    throw new Error(res.message || 'Đăng ký thất bại.');
  };

  const logout = () => {
    setUser(null);
    setToken(null);
    localStorage.removeItem('elearning_token');
    localStorage.removeItem('elearning_user');
  };

  const getDashboardRoute = (role?: Role): string => {
    const targetRole = role || user?.role;
    switch (targetRole) {
      case 'ADMIN':
        return 'admin-dashboard';
      case 'TEACHER':
        return 'teacher-dashboard';
      case 'STUDENT':
      default:
        return 'student-dashboard';
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        login,
        register,
        logout,
        getDashboardRoute,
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
