import type { ProfileSession } from './careerStorage';

export const ELCHERLAB_AUTH_ORIGIN = 'https://auth.elcherlab.com';
export const ELCHERLAB_ACCOUNT_URL = `${ELCHERLAB_AUTH_ORIGIN}/account/`;

export type AuthUser = {
  id: string;
  username: string;
  createdAt?: string;
};

export type AuthActionResult = { ok: true; user: AuthUser } | { ok: false; error: string };

type FetchLike = typeof fetch;

export function isElcherlabHost(hostname: string): boolean {
  const normalized = hostname.trim().toLowerCase();
  return normalized === 'elcherlab.com' || normalized.endsWith('.elcherlab.com');
}

export function toProfileSession(user: AuthUser | null): ProfileSession | null {
  if (!user) return null;
  return {
    accountId: user.id,
    displayName: user.username,
    provider: 'elcherlab-auth',
  };
}

function parseAuthUser(raw: unknown): AuthUser | null {
  if (!raw || typeof raw !== 'object') return null;
  const candidate = raw as Record<string, unknown>;
  const id = candidate.id;
  const username = candidate.username;
  if (
    (typeof id !== 'string' && typeof id !== 'number') ||
    typeof username !== 'string' ||
    !username.trim()
  ) {
    return null;
  }
  return {
    id: String(id),
    username: username.trim(),
    createdAt: typeof candidate.created_at === 'string' ? candidate.created_at : undefined,
  };
}

export async function fetchCurrentUser(
  fetcher: FetchLike = fetch,
  origin: string = ELCHERLAB_AUTH_ORIGIN,
): Promise<{ user: AuthUser | null; reachable: boolean }> {
  try {
    const response = await fetcher(`${origin}/api/me`, {
      method: 'GET',
      credentials: 'include',
    });
    if (!response.ok) return { user: null, reachable: false };
    const data = (await response.json()) as { user?: unknown };
    return { user: parseAuthUser(data?.user), reachable: true };
  } catch {
    return { user: null, reachable: false };
  }
}

export async function loginElcherlab(
  username: string,
  password: string,
  fetcher: FetchLike = fetch,
  origin: string = ELCHERLAB_AUTH_ORIGIN,
): Promise<AuthActionResult> {
  try {
    const response = await fetcher(`${origin}/api/login`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: username.trim(), password }),
    });
    const data = (await response.json().catch(() => ({}))) as { user?: unknown; error?: unknown };
    if (!response.ok) {
      return {
        ok: false,
        error: typeof data.error === 'string' ? data.error : '로그인에 실패했습니다.',
      };
    }
    const user = parseAuthUser(data.user);
    if (!user) return { ok: false, error: '계정 정보를 확인할 수 없습니다.' };
    return { ok: true, user };
  } catch {
    return { ok: false, error: '인증 서버에 연결할 수 없습니다.' };
  }
}

export async function signupElcherlab(
  username: string,
  password: string,
  ageConfirm: boolean,
  fetcher: FetchLike = fetch,
  origin: string = ELCHERLAB_AUTH_ORIGIN,
): Promise<AuthActionResult> {
  try {
    const response = await fetcher(`${origin}/api/signup`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: username.trim(), password, ageConfirm }),
    });
    const data = (await response.json().catch(() => ({}))) as { user?: unknown; error?: unknown };
    if (!response.ok) {
      return {
        ok: false,
        error: typeof data.error === 'string' ? data.error : '회원가입에 실패했습니다.',
      };
    }
    const user = parseAuthUser(data.user);
    if (!user) return { ok: false, error: '가입된 계정 정보를 확인할 수 없습니다.' };
    return { ok: true, user };
  } catch {
    return { ok: false, error: '인증 서버에 연결할 수 없습니다.' };
  }
}

export async function logoutElcherlab(
  fetcher: FetchLike = fetch,
  origin: string = ELCHERLAB_AUTH_ORIGIN,
): Promise<boolean> {
  try {
    const response = await fetcher(`${origin}/api/logout`, {
      method: 'POST',
      credentials: 'include',
    });
    return response.ok;
  } catch {
    return false;
  }
}
