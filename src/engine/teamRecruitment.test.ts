import { describe, expect, it } from 'vitest';
import { createGame } from './game';
import { createSeededRandom } from './random';
import { generateTeamCandidates, tryJoinTeamCandidate } from './teamRecruitment';

describe('teamRecruitment', () => {
  it('generates 3 distinct candidates with higher tiers and acceptance chance for stronger/famous players', () => {
    const rookie = createGame('미스릴 신인', '미스릴', '일반 유저', '원거리 딜러', '아야');
    const veteran = createGame('명성 선수', '데미갓', '아마추어 경험자', '원거리 딜러', '아야');
    veteran.fame = 25;

    const rookieCandidates = generateTeamCandidates(rookie, createSeededRandom(101));
    const veteranCandidates = generateTeamCandidates(veteran, createSeededRandom(101));

    expect(rookieCandidates).toHaveLength(3);
    expect(new Set(rookieCandidates.map((c) => c.teamName)).size).toBe(3);
    for (const candidate of rookieCandidates) {
      expect(candidate.members).toHaveLength(3);
      expect(candidate.members.filter((m) => m.starter)).toHaveLength(2);
      expect(candidate.acceptChance).toBeGreaterThanOrEqual(35);
      expect(candidate.acceptChance).toBeLessThanOrEqual(98);
    }

    expect(veteranCandidates.some((c) => c.tier === '명문 아마추어')).toBe(true);
    const avgRookieChance =
      rookieCandidates.reduce((sum, c) => sum + c.acceptChance, 0) / rookieCandidates.length;
    const avgVeteranChance =
      veteranCandidates.reduce((sum, c) => sum + c.acceptChance, 0) / veteranCandidates.length;
    expect(avgVeteranChance).toBeGreaterThan(avgRookieChance);
  });

  it('blocks tryouts before competitions are unlocked', () => {
    const locked = createGame('아이언 신인', '아이언', '일반 유저', '근거리 딜러', '유키');
    const candidate = generateTeamCandidates(locked, createSeededRandom(7))[0];
    const result = tryJoinTeamCandidate(locked, candidate, () => 0);

    expect(result.accepted).toBe(false);
    expect(result.game.teamName).toBeNull();
  });

  it('joins team with candidate members on acceptance and grants experience on rejection', () => {
    const player = createGame('도전자', '미스릴', '일반 유저', '원거리 딜러', '아야');
    const candidate = generateTeamCandidates(player, createSeededRandom(42))[0];

    const accepted = tryJoinTeamCandidate(player, candidate, () => 0);
    expect(accepted.accepted).toBe(true);
    expect(accepted.game.teamName).toBe(candidate.teamName);
    expect(accepted.game.careerLeague).toBe('아마추어');
    expect(accepted.game.credits).toBe(player.credits + candidate.signingBonus);
    expect(accepted.game.teamMembers).toHaveLength(3);

    const rejected = tryJoinTeamCandidate(player, candidate, () => 0.99);
    expect(rejected.accepted).toBe(false);
    expect(rejected.game.teamName).toBeNull();
    expect(rejected.game.fame).toBe(player.fame + 1);
    expect(rejected.game.stats.teamwork).toBe(player.stats.teamwork + 1);
  });
});
