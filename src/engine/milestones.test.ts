import { describe, expect, it } from 'vitest';
import { createGame } from './game';
import { createSeededRandom } from './random';
import { evaluateMilestones } from './milestones';

describe('evaluateMilestones', () => {
  it('returns 16 milestones with 0 unlocked for a fresh Iron rookie', () => {
    const game = createGame(
      '신인',
      '아이언',
      '일반 유저',
      '근거리 딜러',
      '유키',
      ['physical', 'macro'],
      createSeededRandom(3),
    );
    const summary = evaluateMilestones(game);
    expect(summary.totalCount).toBe(16);
    expect(summary.unlockedCount).toBe(0);
    expect(summary.percent).toBe(0);
  });

  it('unlocks rank, competition, growth, and legacy milestones accurately', () => {
    const game = createGame(
      '전설',
      '이터니티',
      '피지컬 괴물',
      '원거리 딜러',
      '리오',
      ['physical', 'combat'],
      createSeededRandom(9),
    );
    game.rp = 9800;
    game.fame = 82;
    game.season = 20;
    game.stats.physical = 90;
    game.mastery['리오'] = 92;
    game.equipment = ['mouse', 'monitor', 'keyboard', 'chair'];
    game.careerLeague = 'KEL';
    game.competitionHistory = [
      { season: 11, kind: 'KEL', stage: 7, place: 1, points: 400 },
      { season: 6, kind: '마스터즈', stage: 4, place: 1, points: 400 },
      { season: 2, kind: '지역 컵', stage: 2, place: 1, points: 0 },
    ];
    game.matches = [{ name: '리오', place: 1, kills: 8, tk: 14, rp: 95, fee: 60 }];
    game.hallOfFameHonors = ['스타즈', '히어로즈', '아너스'];

    const summary = evaluateMilestones(game);
    expect(summary.unlockedCount).toBe(16);
    expect(summary.percent).toBe(100);
  });
});
