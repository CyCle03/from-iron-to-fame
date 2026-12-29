import { describe, expect, it } from 'vitest';
import { createGame } from '../engine/game';
import { formatCareerShareText } from './careerCard';

describe('formatCareerShareText', () => {
  it('formats an active career summary', () => {
    const game = {
      ...createGame('루키', '다이아몬드', '일반 유저', '근거리 딜러', '유키'),
      season: 12,
      rp: 5400,
      fame: 62,
      trophies: 2,
      teamName: '루미아 웨이브',
    };
    const text = formatCareerShareText(game);

    expect(text).toContain('[광물에서 명전까지] 루키 (다이아몬드 · 5,400 RP)');
    expect(text).toContain('현역 S12 · 근거리 딜러 | 대표 실험체 유키');
    expect(text).toContain('소속: 루미아 웨이브 · 인지도 62/100 · 트로피 2개');
    expect(text).not.toContain('대표 수상:');
  });

  it('includes Hall of Fame and top award for retired careers', () => {
    const game = {
      ...createGame('전설', '이터니티', '일반 유저', '원거리 딜러', '아야'),
      retired: true,
      retirementSeason: 20,
      rp: 9800,
      fame: 95,
      trophies: 6,
      hallOfFame: true,
      awards: ['KEL 시즌 MVP'],
    };
    const text = formatCareerShareText(game);

    expect(text).toContain('은퇴 S20 · 원거리 딜러 | 대표 실험체 아야');
    expect(text).toContain('명예의 전당 헌액');
    expect(text).toContain('대표 수상: KEL 시즌 MVP');
  });
});
