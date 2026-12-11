import {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from 'react';
import { useAuth } from '../auth/useAuth';
import { PERMISSIONS } from '../auth/permissions';
import { ApiClientError } from '../api/errors';
import { exchangeOrganizerToken } from '../api/events/organizerExchange';
import {
  clearEventsToken,
  exchangeEventsSession,
  getEventsSnapshot,
  resetEventsExchanger,
  setEventsExchanger,
  subscribeEvents,
} from '../events-auth/eventsTokenStore';

interface OrganizerAuthValue {
  loading: boolean;
  error: string | null;
  /** 停用或凭证已撤销时不再自动换票。 */
  blocked: boolean;
  retry: () => void;
}

export const OrganizerAuthContext = createContext<OrganizerAuthValue | null>(null);

export function OrganizerAuthProvider({ children }: { children: ReactNode }) {
  const { permissionsLoaded, hasPermission, currentUser } = useAuth();
  useSyncExternalStore(subscribeEvents, getEventsSnapshot, getEventsSnapshot);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [blocked, setBlocked] = useState(false);
  const startedRef = useRef(false);

  const runExchange = useCallback(async () => {
    setLoading(true);
    setError(null);
    setBlocked(false);
    try {
      await exchangeEventsSession();
    } catch (err) {
      const client = err instanceof ApiClientError ? err : null;
      const code = client?.code;
      const stop = code === 'ACCOUNT_DISABLED' || code === 'TOKEN_REVOKED';
      setBlocked(stop);
      setError(client?.message || '接入主办方活动服务失败，请稍后重试。');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    setEventsExchanger(exchangeOrganizerToken);
    return () => {
      resetEventsExchanger();
      clearEventsToken();
    };
  }, []);

  useEffect(() => {
    if (!permissionsLoaded) return;
    if (currentUser?.mustChangePassword) {
      setLoading(false);
      return;
    }
    if (!hasPermission(PERMISSIONS.ORGANIZER_ACCESS)) {
      setLoading(false);
      setError('当前账号没有主办方工作台权限。');
      setBlocked(true);
      return;
    }
    if (startedRef.current) return;
    startedRef.current = true;
    void runExchange();
  }, [permissionsLoaded, hasPermission, currentUser?.mustChangePassword, runExchange]);

  const retry = useCallback(() => {
    if (blocked) return;
    startedRef.current = true;
    void runExchange();
  }, [blocked, runExchange]);

  const value = useMemo(
    () => ({ loading, error, blocked, retry }),
    [loading, error, blocked, retry]
  );

  return (
    <OrganizerAuthContext.Provider value={value}>{children}</OrganizerAuthContext.Provider>
  );
}
