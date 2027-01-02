// @vitest-environment jsdom

import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createGame } from '../engine/game';
import { ExperimentPoolOverview } from './ExperimentPoolOverview';

afterEach(cleanup);

describe('ExperimentPoolOverview', () => {
  it('renders main and sub experiments with mastery bars, role coverage, and manage shortcut', async () => {
    const user = userEvent.setup();
    const onManagePool = vi.fn();
    const game = createGame('풀 테스트', '골드', '일반 유저', '원거리 딜러', '아야');
    game.experimentPool = ['아야', '유키', '요한'];
    game.mastery = { 아야: 42, 유키: 24, 요한: 16 };

    render(<ExperimentPoolOverview game={game} onManagePool={onManagePool} />);

    expect(screen.getByText('내 실험체 폭 (3명)')).toBeTruthy();
    expect(screen.getByText('3역할 커버')).toBeTruthy();
    expect(screen.getByText('아야')).toBeTruthy();
    expect(screen.getByText('유키')).toBeTruthy();
    expect(screen.getByText('요한')).toBeTruthy();
    expect(screen.getByText('42')).toBeTruthy();
    expect(screen.getByText('24')).toBeTruthy();
    expect(screen.getByText('16')).toBeTruthy();

    await user.click(screen.getByRole('button', { name: '풀 관리 →' }));
    expect(onManagePool).toHaveBeenCalledOnce();
  });
});
