import {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import * as authApi from '../api/auth';
import { AUTH_MESSAGES, ApiClientError, getLoginPath } from '../api/errors';
import { clearEventsToken } from '../events-auth/eventsTokenStore';
import { hasPermission as checkPermission } from './permissions';
import { clearStoredToken, getStoredToken, setStoredToken } from './token';
import type { AdminUser, LoginPayload, LoginResult } from './types';

export interface AuthContextValue {
  token: string | null;
  currentUser: AdminUser | null;
  permissions: string[];
  permissionsLoaded: boolean;
  isAuthenticated: boolean;
  login: (payload: LoginPayload) => Promise<AdminUser>;
  /** 修改密码后替换 Admin Token，并清掉内存中的 Events Token。 */
  replaceSession: (result: LoginResult) => void;
  logout: () => Promise<void>;
  hasPermission: (code: string) => boolean;
  refreshMe: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(() => getStoredToken());
  const [currentUser, setCurrentUser] = useState<AdminUser | null>(null);
  const [permissions, setPermissions] = useState<string[]>([]);
  const [permissionsLoaded, setPermissionsLoaded] = useState(false);

  const resetAuth = useCallback(() => {
    clearStoredToken();
    setToken(null);
    setCurrentUser(null);
    setPermissions([]);
    setPermissionsLoaded(true);
  }, []);

  const refreshMe = useCallback(async () => {
    const stored = getStoredToken();
    if (!stored) {
      setToken(null);
      setCurrentUser(null);
      setPermissions([]);
      setPermissionsLoaded(true);
      return;
    }

    // /me 完成前保持 permissionsLoaded=false，避免菜单闪烁
    setPermissionsLoaded(false);

    try {
      const me = await authApi.getMe();
      setToken(stored);
      setCurrentUser(me.user);
      setPermissions(me.permissions ?? []);
      setPermissionsLoaded(true);
    } catch (err) {
      resetAuth();
      // 401/403 已由 request 拦截器跳转；此处兜底确保登录页可见
      if (
        err instanceof ApiClientError &&
        (err.status === 401 || err.status === 403)
      ) {
        return;
      }
    }
  }, [resetAuth]);

  useEffect(() => {
    void refreshMe();
  }, [refreshMe]);

  useEffect(() => {
    const onUnauthorized = () => {
      setToken(null);
      setCurrentUser(null);
      setPermissions([]);
      setPermissionsLoaded(true);
    };
    window.addEventListener('lda:unauthorized', onUnauthorized);
    return () => window.removeEventListener('lda:unauthorized', onUnauthorized);
  }, []);

  const login = useCallback(async (payload: LoginPayload) => {
    const result = await authApi.login(payload);
    setStoredToken(result.token);
    setToken(result.token);
    setCurrentUser(result.user);
    setPermissions(result.permissions ?? []);
    setPermissionsLoaded(true);
    return result.user;
  }, []);

  const replaceSession = useCallback((result: LoginResult) => {
    clearEventsToken();
    setStoredToken(result.token);
    setToken(result.token);
    setCurrentUser(result.user);
    setPermissions(result.permissions ?? []);
    setPermissionsLoaded(true);
  }, []);

  const logout = useCallback(async () => {
    clearEventsToken();
    try {
      await authApi.logout();
    } finally {
      resetAuth();
      if (typeof window !== 'undefined') {
        window.location.assign(getLoginPath());
      }
    }
  }, [resetAuth]);

  const hasPermission = useCallback(
    (code: string) => checkPermission(permissions, code),
    [permissions]
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      token,
      currentUser,
      permissions,
      permissionsLoaded,
      isAuthenticated: Boolean(token && currentUser),
      login,
      replaceSession,
      logout,
      hasPermission,
      refreshMe,
    }),
    [
      token,
      currentUser,
      permissions,
      permissionsLoaded,
      login,
      replaceSession,
      logout,
      hasPermission,
      refreshMe,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export { AUTH_MESSAGES };
