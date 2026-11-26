import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import {
  apiGet,
  apiMutate,
  setAuthToken,
  setUnauthorizedHandler,
} from '../lib/api';
import type { AdminUser } from '../lib/types';

interface AuthContextValue {
  admin: AdminUser | null;
  initialized: boolean;
  loading: boolean;
  refreshAuth: () => Promise<void>;
  setAdminUser: (admin: AdminUser | null, token?: string | null, rememberMe?: boolean) => void;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue>({
  admin: null,
  initialized: true,
  loading: true,
  refreshAuth: async () => {},
  setAdminUser: () => {},
  logout: async () => {},
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [admin, setAdmin] = useState<AdminUser | null>(null);
  const [initialized, setInitialized] = useState(true);
  const [loading, setLoading] = useState(true);

  const refreshAuth = useCallback(async () => {
    try {
      const res = await apiGet<{ initialized: boolean; admin: AdminUser | null }>(
        '/api/auth/status',
      );
      setInitialized(res.initialized);
      setAdmin(res.admin);
      if (!res.admin) {
        setAuthToken(null);
      }
    } catch {
      setAuthToken(null);
      setAdmin(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      setAuthToken(null);
      setAdmin(null);
    });
    void refreshAuth();
    return () => {
      setUnauthorizedHandler(null);
    };
  }, [refreshAuth]);

  const setAdminUser = useCallback(
    (nextAdmin: AdminUser | null, token?: string | null, rememberMe = false) => {
      if (token !== undefined) {
        setAuthToken(token, rememberMe);
      } else if (!nextAdmin) {
        setAuthToken(null);
      }
      setAdmin(nextAdmin);
      if (nextAdmin) setInitialized(true);
    },
    [],
  );

  const logout = useCallback(async () => {
    try {
      await apiMutate('POST', '/api/auth/logout');
    } finally {
      setAuthToken(null);
      setAdmin(null);
    }
  }, []);

  return (
    <AuthContext.Provider
      value={{ admin, initialized, loading, refreshAuth, setAdminUser, logout }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
