import { describe, expect, it } from 'vitest';
import {
  backgrounds,
  createGame,
  retireCareer,
  roleExperiments,
  runSeason,
  validateGameState,
  type Background,
  type Role,
} from './game';
import { canEnterCommunityCup, canEnterMasters } from './careerRules';
import { rankEntryFee, rankFor } from './rank';
import { createSeededRandom } from './random';

describe('edge-case invariants & matrix coverage', () => {
  it('keeps state valid across every background x role creation matrix', () => {
    const bgList = Object.keys(backgrounds) as Background[];
    const roleList = Object.keys(roleExperiments) as Role[];
    let seed = 101;
    for (const bg of bgList) {
      for (const role of roleList) {
        const main = roleExperiments[role][0];
        const game = createGame(
          '매트릭스',
          '아이언',
          bg,
          role,
          main,
          ['physical', 'macro'],
          createSeededRandom(seed++),
        );
        expect(validateGameState(game)).toEqual([]);
      }
    }
  });

  it('enforces exact rank and competition thresholds at boundary RP values', () => {
    const base = createGame(
      '경계값',
      '아이언',
      '일반 유저',
      '근거리 딜러',
      '유키',
      ['physical', 'macro'],
      createSeededRandom(7),
    );
    base.teamName = '테스트팀';
    base.careerLeague = '마스터즈';
    base.fame = 25;

    expect(rankFor(0)).toBe('아이언');
    expect(rankEntryFee(0)).toBe(0);

    expect(rankFor(7599)).toBe('메테오라이트');
    expect(rankFor(7600)).toBe('미스릴');
    expect(canEnterCommunityCup({ ...base, rp: 7599, careerLeague: '솔로', teamName: null })).toBe(false);
    expect(canEnterCommunityCup({ ...base, rp: 7600, careerLeague: '솔로', teamName: null })).toBe(true);

    expect(rankFor(8399)).toBe('미스릴');
    expect(rankFor(8400)).toBe('데미갓');
    expect(canEnterMasters({ ...base, rp: 8399 })).toBe(false);
    expect(canEnterMasters({ ...base, rp: 8400 })).toBe(true);

    expect(rankFor(9599)).toBe('데미갓');
    expect(rankFor(9600)).toBe('이터니티');
  });

  it('records season stat growth deltas and keeps retirement idempotent', () => {
    const start = createGame(
      '성장체크',
      '아이언',
      '일반 유저',
      '원거리 딜러',
      '리오',
      ['physical', 'combat'],
      createSeededRandom(42),
    );
    const after = runSeason(start, 'rank', createSeededRandom(42));
    expect(after.lastSeasonSummary).not.toBeNull();
    expect(after.lastSeasonSummary?.statDeltas).toBeDefined();
    expect(typeof after.lastSeasonSummary?.masteryDelta).toBe('number');
    expect(validateGameState(after)).toEqual([]);

    const retiredOnce = retireCareer(after);
    const retiredTwice = retireCareer(retiredOnce);
    expect(retiredOnce.retired).toBe(true);
    expect(retiredTwice.retirementSeason).toBe(retiredOnce.retirementSeason);
  });
});
