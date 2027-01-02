// @vitest-environment jsdom

import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createGame } from '../engine/game';
import { CompetitionLockedView, TournamentView } from './TournamentView';

afterEach(cleanup);

describe('CompetitionLockedView and TournamentView gating', () => {
  it('shows rank and fame unlock progress before competitions open and navigates back to dashboard', async () => {
    const user = userEvent.setup();
    const onGoDashboard = vi.fn();
    const rookie = createGame('신인', '아이언', '일반 유저', '근거리 딜러', '유키');

    render(<CompetitionLockedView game={rookie} onGoDashboard={onGoDashboard} />);

    expect(screen.getByText('아직 랭크 육성 단계입니다')).toBeTruthy();
    expect(screen.getByText('120 / 7,600 RP')).toBeTruthy();
    expect(screen.getByText('0 / 5')).toBeTruthy();

    await user.click(screen.getByRole('button', { name: '대시보드에서 랭크 시즌 진행하기' }));
    expect(onGoDashboard).toHaveBeenCalledOnce();
  });

  it('keeps Super Masters locked for Mithril players without a Demigod team, then unlocks for Demigod teams', () => {
    const mithrilSolo = createGame('미스릴 솔로', '미스릴', '일반 유저', '원거리 딜러', '아야');
    const { rerender } = render(<TournamentView game={mithrilSolo} result={null} onChange={vi.fn()} />);

    expect(screen.getByText('데미갓(8,400 RP) 이상 · 소속 팀 달성 시 해금')).toBeTruthy();
    expect(screen.queryByRole('button', { name: /슈퍼 마스터즈 페이즈 진행/ })).toBeNull();

    const demigodTeam = createGame('데미갓 프로', '데미갓', '이론 분석가', '원거리 딜러', '아야');
    demigodTeam.teamName = '루미아 챌린저스';
    demigodTeam.careerLeague = '마스터즈';
    rerender(<TournamentView game={demigodTeam} result={null} onChange={vi.fn()} />);

    expect(screen.getByRole('button', { name: /슈퍼 마스터즈 페이즈 진행/ })).toBeTruthy();
  });
});
