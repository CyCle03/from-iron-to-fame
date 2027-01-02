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
    expect(onCreate.mock.calls[0][0].trainingFocus).toEqual(['physical', 'focus']);
  });

  it('auto-selects recommended training focus by background and role, shows key stats guide, and allows re-applying recommendation', async () => {
    const user = userEvent.setup();
    const onCreate = vi.fn();
    render(<CreateCareer onCreate={onCreate} />);

    // Step 0: choose background with a penalty (피지컬 괴물: macro -5)
    await user.click(screen.getByRole('button', { name: /피지컬 괴물/ }));
    await user.click(screen.getByRole('button', { name: '다음' }));

    // Step 1: verify role key stats are displayed and select 탱커
    expect(screen.getByText('주요 능력치 · 팀워크 · 판단')).toBeTruthy();
    await user.click(screen.getByRole('button', { name: /탱커/ }));
    await user.click(screen.getByRole('button', { name: '다음' }));

    // Step 2: 탱커 + 피지컬 괴물 => teamwork (role primary) + macro (background penalty)
    const focus1 = screen.getByLabelText('중점 1') as HTMLSelectElement;
    const focus2 = screen.getByLabelText('중점 2') as HTMLSelectElement;
    expect(focus1.value).toBe('teamwork');
    expect(focus2.value).toBe('macro');
    expect(screen.getByText('추천 자동 선택됨')).toBeTruthy();
    expect(screen.getByText('경기력 핵심 능력치 (6종)')).toBeTruthy();
    expect(screen.getByText('보조 능력치 (2종)')).toBeTruthy();

    // Manually customize focus, then re-apply recommended focus
    await user.selectOptions(focus1, 'mental');
    expect(screen.getByText('직접 설정됨')).toBeTruthy();
    await user.click(screen.getByRole('button', { name: /추천 조합 적용/ }));
    expect(focus1.value).toBe('teamwork');
    expect(focus2.value).toBe('macro');
    expect(screen.getByText('추천 자동 선택됨')).toBeTruthy();

    await user.click(screen.getByRole('button', { name: '다음' }));
    await user.click(screen.getByRole('button', { name: '커리어 시작' }));

    expect(onCreate).toHaveBeenCalledOnce();
    expect(onCreate.mock.calls[0][0].trainingFocus).toEqual(['teamwork', 'macro']);
  });
});
