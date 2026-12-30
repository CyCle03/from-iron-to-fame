import { describe, expect, it, vi } from 'vitest';
import {
  fetchCurrentUser,
  isElcherlabHost,
  loginElcherlab,
  logoutElcherlab,
  signupElcherlab,
  toProfileSession,
} from './elcherlabAuth';

describe('elcherlabAuth adapter', () => {
  it('detects elcherlab.com domains and builds ProfileSession', () => {
    expect(isElcherlabHost('fame.elcherlab.com')).toBe(true);
    expect(isElcherlabHost('elcherlab.com')).toBe(true);
    expect(isElcherlabHost('lumia.worlds')).toBe(false);
    expect(isElcherlabHost('localhost')).toBe(false);

    expect(toProfileSession({ id: '42', username: 'elcher' })).toEqual({
      accountId: '42',
      displayName: 'elcher',
      provider: 'elcherlab-auth',
    });
    expect(toProfileSession(null)).toBeNull();
  });

  it('fetches /api/me with credentials include and handles network errors safely', async () => {
    const okFetch = vi.fn(
      async () =>
        new Response(JSON.stringify({ user: { id: 7, username: 'yechan' } }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
    ) as unknown as typeof fetch;

    const result = await fetchCurrentUser(okFetch);
    expect(result).toEqual({
      reachable: true,
      user: { id: '7', username: 'yechan', createdAt: undefined },
    });
    expect(okFetch).toHaveBeenCalledWith('https://auth.elcherlab.com/api/me', {
      method: 'GET',
      credentials: 'include',
    });

    const failFetch = vi.fn(async () => {
      throw new Error('network error');
    }) as unknown as typeof fetch;
    expect(await fetchCurrentUser(failFetch)).toEqual({ user: null, reachable: false });
  });

  it('handles login, signup, and logout responses', async () => {
    const loginFetch = vi.fn(
      async () => new Response(JSON.stringify({ user: { id: '11', username: 'pro_user' } }), { status: 200 }),
    ) as unknown as typeof fetch;
    expect(await loginElcherlab('pro_user', 'secret123', loginFetch)).toEqual({
      ok: true,
      user: { id: '11', username: 'pro_user', createdAt: undefined },
    });

    const badSignupFetch = vi.fn(
      async () => new Response(JSON.stringify({ error: '이미 사용 중인 아이디입니다.' }), { status: 409 }),
    ) as unknown as typeof fetch;
    expect(await signupElcherlab('dup', 'secret123', true, badSignupFetch)).toEqual({
      ok: false,
      error: '이미 사용 중인 아이디입니다.',
    });

    const logoutFetch = vi.fn(async () => new Response('{}', { status: 200 })) as unknown as typeof fetch;
    expect(await logoutElcherlab(logoutFetch)).toBe(true);
  });
});
