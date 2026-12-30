// @vitest-environment jsdom

import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AuthControls } from './AuthControls';

afterEach(cleanup);

describe('AuthControls', () => {
  it('submits login credentials and closes modal on success', async () => {
    const user = userEvent.setup();
    const onLogin = vi.fn(async () => ({ ok: true as const, user: { id: '7', username: 'yechan' } }));
    const onSignup = vi.fn(async () => ({ ok: false as const, error: 'unused' }));
    const onLogout = vi.fn(async () => {});

    render(<AuthControls user={null} onLogin={onLogin} onSignup={onSignup} onLogout={onLogout} />);

    await user.click(screen.getByRole('button', { name: 'Elcherlab 로그인' }));
    await user.type(screen.getByLabelText('아이디'), 'yechan');
    await user.type(screen.getByLabelText('비밀번호'), 'secret123');
    await user.click(screen.getByRole('button', { name: '로그인' }));

    expect(onLogin).toHaveBeenCalledWith('yechan', 'secret123');
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('requires age confirmation for signup and supports logout when connected', async () => {
    const user = userEvent.setup();
    const onLogin = vi.fn(async () => ({ ok: false as const, error: 'unused' }));
    const onSignup = vi.fn(async () => ({ ok: true as const, user: { id: '8', username: 'rookie' } }));
    const onLogout = vi.fn(async () => {});

    const { rerender } = render(
      <AuthControls user={null} onLogin={onLogin} onSignup={onSignup} onLogout={onLogout} />,
    );

    await user.click(screen.getByRole('button', { name: 'Elcherlab 로그인' }));
    await user.click(screen.getByRole('tab', { name: '회원가입' }));
    await user.type(screen.getByLabelText('아이디'), 'rookie');
    await user.type(screen.getByLabelText('비밀번호'), 'secret123');
    await user.click(screen.getByRole('button', { name: '가입하고 시작' }));
    expect(screen.getByRole('alert').textContent).toContain('만 14세 이상');
    expect(onSignup).not.toHaveBeenCalled();

    rerender(
      <AuthControls
        user={{ id: '8', username: 'rookie' }}
        onLogin={onLogin}
        onSignup={onSignup}
        onLogout={onLogout}
      />,
    );
    await user.click(screen.getByRole('button', { name: '@rookie' }));
    await user.click(screen.getByRole('button', { name: '로그아웃' }));
    expect(onLogout).toHaveBeenCalledOnce();
  });
});
