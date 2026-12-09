import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { User, SalesProfile } from '../types/sales';
import { get } from '../lib/api';
import { saveUser, clearTokens, clearUser, getUser, getAccessToken } from '../lib/auth';
import { auth } from '../lib/firebase';
import { signOut } from 'firebase/auth';

interface AuthContextType {
  user: User | null;
  profile: SalesProfile | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  logout: () => void;
  refreshProfile: () => Promise<void>;
  refreshUser: () => Promise<void>;
  setAuthData: (user: User, profile: SalesProfile) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<SalesProfile | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const logout = useCallback(async () => {
    try {
      await signOut(auth);
    } catch (err) {
      console.error('Firebase signOut error:', err);
    }
    clearTokens();
    clearUser();
    setUser(null);
    setProfile(null);
    if (typeof window !== 'undefined' && window.location.pathname !== '/login') {
      window.location.href = '/login';
    }
  }, []);

  const setAuthData = useCallback((newUser: User, newProfile: SalesProfile) => {
    setUser(newUser);
    setProfile(newProfile);
    saveUser(newUser, newProfile);
  }, []);

  const refreshProfile = useCallback(async () => {
    try {
      const res = await get<{ user: User; profile: SalesProfile }>('/auth/me');
      if (res.success && res.data) {
        setUser(res.data.user);
        setProfile(res.data.profile);
        saveUser(res.data.user, res.data.profile);
      }
    } catch (err) {
      console.error('Failed to refresh profile:', err);
    }
  }, []);

  // Initialize session on mount
  useEffect(() => {
    const initAuth = async () => {
      const token = getAccessToken();
      const cached = getUser();

      if (!token) {
        setIsLoading(false);
        return;
      }

      if (cached?.user && cached?.profile) {
        setUser(cached.user);
        setProfile(cached.profile);
      }

      try {
        const res = await get<{ user: User; profile: SalesProfile }>('/auth/me');
        if (res.success && res.data) {
          setUser(res.data.user);
          setProfile(res.data.profile);
          saveUser(res.data.user, res.data.profile);
        } else {
          logout();
        }
      } catch (err) {
        // If cached exists, keep offline fallback or if 401 interceptor handles it
        if (!cached) {
          logout();
        }
      } finally {
        setIsLoading(false);
      }
    };

    initAuth();
  }, [logout]);

  const isAuthenticated = Boolean(user && profile && getAccessToken());

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        isLoading,
        isAuthenticated,
        logout,
        refreshProfile,
        refreshUser: refreshProfile,
        setAuthData,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextType {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
