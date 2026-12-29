// @vitest-environment jsdom

import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { CreateCareer } from './CreateCareer';

afterEach(cleanup);

describe('CreateCareer onboarding flow', () => {
  it('starts a career immediately with quick start and displays the non-official fan disclaimer', async () => {
    const user = userEvent.setup();
    const onCreate = vi.fn();
    render(<CreateCareer onCreate={onCreate} />);

    expect(screen.getByText(/님블뉴런의 공식 콘텐츠가 아닙니다/)).toBeTruthy();
    expect(screen.getByText('피지컬 +10')).toBeTruthy();
    expect(screen.getByText('운영 -5')).toBeTruthy();
    expect(screen.getByText('모든 능력치 균등 (±0)')).toBeTruthy();
    await user.click(screen.getByRole('button', { name: /빠른 시작/ }));

    expect(onCreate).toHaveBeenCalledOnce();
    expect(onCreate.mock.calls[0][0].name).toBe('루미아 신인');
  });

  it('allows selecting a specific main experiment within the chosen role', async () => {
    const user = userEvent.setup();
    const onCreate = vi.fn();
    render(<CreateCareer onCreate={onCreate} />);

    await user.click(screen.getByRole('button', { name: '다음' }));
    await user.click(screen.getByRole('button', { name: /원거리 딜러/ }));
    await user.selectOptions(screen.getByLabelText(/주력 실험체/), '아야');
    await user.click(screen.getByRole('button', { name: '다음' }));
    await user.click(screen.getByRole('button', { name: '다음' }));
    await user.click(screen.getByRole('button', { name: '커리어 시작' }));

    expect(onCreate).toHaveBeenCalledOnce();
    expect(onCreate.mock.calls[0][0].main).toBe('아야');
    expect(onCreate.mock.calls[0][0].role).toBe('원거리 딜러');
  });
});
