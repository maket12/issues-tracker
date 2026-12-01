import { createContext, ReactNode, useCallback, useContext, useEffect, useState } from 'react';
import { getCurrentUser, loginUser, logoutUser } from '../api/auth';
import { clearAuthToken, getAuthToken, setAuthToken } from '../api/client';
import { Permission, User } from '../types/auth';

export interface AuthContextValue {
  user: User | null;
  loading: boolean;
  isProviderMounted: boolean;
  login: (email: string, password: string) => Promise<User>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<User | null>;
  hasPermission: (permission: Permission) => boolean;
}

const AuthContext = createContext<AuthContextValue>({
  user: null,
  loading: false,
  isProviderMounted: false,
  login: async () => {
    throw new Error('AuthProvider is not mounted');
  },
  logout: async () => {},
  refreshUser: async () => null,
  hasPermission: () => true,
});

interface AuthProviderProps {
  children: ReactNode;
  initialUser?: User | null;
}

export function AuthProvider({ children, initialUser }: AuthProviderProps) {
  const [user, setUser] = useState<User | null>(initialUser ?? null);
  const [loading, setLoading] = useState<boolean>(
    initialUser === undefined && import.meta.env.MODE !== 'test',
  );

  const refreshUser = useCallback(async (): Promise<User | null> => {
    try {
      const me = await getCurrentUser();
      setUser(me);
      return me;
    } catch {
      clearAuthToken();
      setUser(null);
      return null;
    }
  }, []);

  useEffect(() => {
    if (initialUser !== undefined) return;
    if (import.meta.env.MODE === 'test' && !getAuthToken()) {
      setLoading(false);
      return;
    }

    let active = true;
    setLoading(true);
    getCurrentUser()
      .then((me) => {
        if (active) setUser(me);
      })
      .catch(() => {
        if (active) {
          clearAuthToken();
          setUser(null);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [initialUser]);

  const login = useCallback(async (email: string, password: string): Promise<User> => {
    const session = await loginUser({ email, password });
    setAuthToken(session.token);
    setUser(session.user);
    return session.user;
  }, []);

  const logout = useCallback(async (): Promise<void> => {
    try {
      await logoutUser();
    } catch {
      // Clear local session even if server session already expired
    } finally {
      clearAuthToken();
      setUser(null);
    }
  }, []);

  const hasPermission = useCallback(
    (permission: Permission): boolean => {
      if (!user) return false;
      return user.permissions.includes(permission);
    },
    [user],
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isProviderMounted: true,
        login,
        logout,
        refreshUser,
        hasPermission,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  return useContext(AuthContext);
}
