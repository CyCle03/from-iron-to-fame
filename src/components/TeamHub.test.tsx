// @vitest-environment jsdom

import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createGame } from '../engine/game';
import { SquadSynergyHud } from './SquadSynergyHud';
import { TeamHub } from './TeamHub';

afterEach(cleanup);

describe('SquadSynergyHud and TeamHub team recruitment gating', () => {
  it('hides 3-person squad teammates until player joins a team, then reveals full synergy HUD', () => {
    const solo = createGame('솔로 신인', '아이언', '일반 유저', '스킬 증폭 딜러', '바바라');
    const { rerender } = render(<SquadSynergyHud game={solo} />);

    expect(screen.getByText('솔로 랭크 활동 중 · 소속 팀 없음')).toBeTruthy();
    expect(screen.queryByText(/3인 스쿼드 · 활성 시너지/)).toBeNull();

    const joined = { ...solo, teamName: '서울 바이퍼스', careerLeague: '아마추어' as const };
    rerender(<SquadSynergyHud game={joined} />);
    expect(screen.getByText(/3인 스쿼드 · 활성 시너지/)).toBeTruthy();
  });

  it('locks team recruitment before competition unlock and opens tryouts once unlocked', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();

    const ironSolo = createGame('아이언 신인', '아이언', '일반 유저', '근거리 딜러', '유키');
    const { rerender } = render(<TeamHub game={ironSolo} onChange={onChange} />);
    expect(screen.getByText('팀 구하기는 대회 해금 후 열립니다')).toBeTruthy();
    expect(screen.queryByRole('button', { name: /트라이아웃 지원/ })).toBeNull();

    const mithrilSolo = createGame('미스릴 도전자', '미스릴', '일반 유저', '원거리 딜러', '아야');
    rerender(<TeamHub game={mithrilSolo} onChange={onChange} />);

    expect(screen.getByText('팀 구하기 · 트라이아웃 지원')).toBeTruthy();
    const applyButtons = screen.getAllByRole('button', { name: '트라이아웃 지원' });
    expect(applyButtons).toHaveLength(3);

    await user.click(applyButtons[0]);
    expect(onChange).toHaveBeenCalledOnce();
  });
});
