import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  fetchCurrentUser,
  isElcherlabHost,
  loginElcherlab,
  logoutElcherlab,
  signupElcherlab,
  toProfileSession,
  type AuthActionResult,
  type AuthUser,
} from '../adapters/elcherlabAuth';

export function useElcherlabAuth() {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(() =>
    typeof window !== 'undefined' ? isElcherlabHost(window.location.hostname) : false,
  );
  const [reachable, setReachable] = useState(true);

  const refresh = useCallback(async () => {
    setLoading(true);
    const result = await fetchCurrentUser();
    setUser(result.user);
    setReachable(result.reachable);
    setLoading(false);
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined' || !isElcherlabHost(window.location.hostname)) return;

    let cancelled = false;
    void fetchCurrentUser().then((result) => {
      if (cancelled) return;
      setUser(result.user);
      setReachable(result.reachable);
      setLoading(false);
    });

    return () => {
      cancelled = true;
    };
  }, []);

  const login = useCallback(async (username: string, password: string): Promise<AuthActionResult> => {
    const result = await loginElcherlab(username, password);
    if (result.ok) {
      setUser(result.user);
      setReachable(true);
    }
    return result;
  }, []);

  const signup = useCallback(
    async (username: string, password: string, ageConfirm: boolean): Promise<AuthActionResult> => {
      const result = await signupElcherlab(username, password, ageConfirm);
      if (result.ok) {
        setUser(result.user);
        setReachable(true);
      }
      return result;
    },
    [],
  );

  const logout = useCallback(async () => {
    await logoutElcherlab();
    setUser(null);
  }, []);

  const session = useMemo(() => toProfileSession(user), [user]);

  return { user, session, loading, reachable, login, signup, logout, refresh };
}
