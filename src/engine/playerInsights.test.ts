import { describe, expect, it } from 'vitest';
import { createGame } from './game';
import {
  collectActionNeeded,
  evaluatePatchNotes,
  evaluatePoolFlexibility,
  leagueBenchmarkStat,
  statGrade,
} from './playerInsights';

describe('playerInsights', () => {
  it('assigns S-D grades and league benchmarks consistently', () => {
    expect(statGrade(90)).toBe('S');
    expect(statGrade(75)).toBe('A');
    expect(statGrade(60)).toBe('B');
    expect(statGrade(45)).toBe('C');
    expect(statGrade(38)).toBe('D');
    expect(leagueBenchmarkStat('KEL')).toBeGreaterThan(leagueBenchmarkStat('솔로'));
  });

  it('evaluates patch notes and experiment pool meta fit', () => {
    const base = createGame('분석 선수', '골드', '일반 유저', '원거리 딜러', '리오');
    const summary = evaluatePatchNotes({
      ...base,
      seasonMeta: {
        season: 11,
        name: '원딜 강세 메타',
        description: '원거리 딜러 중심 메타',
        strongRoles: ['원거리 딜러'],
      },
    });

    expect(summary.buffedRoles).toEqual(['원거리 딜러']);
    expect(summary.poolFitCount).toBe(summary.poolTotal);
    expect(summary.otherRoles).not.toContain('원거리 딜러');
  });

  it('collects pending action items for turning points, expiring contracts, offers, and camps', () => {
    const game = {
      ...createGame('알림 선수', '미스릴', '일반 유저', '근거리 딜러', '유키'),
      turningPointAvailable: true,
      credits: 900,
      contract: { team: '루미아 웨이브', league: '마스터즈' as const, salary: 500, seasonsRemaining: 1 },
      scoutOffers: [
        {
          team: '아스트라 나이츠',
          league: '마스터즈' as const,
          salary: 650,
          seasonsRemaining: 2,
          signingBonus: 200,
        },
      ],
    };

    const items = collectActionNeeded(game);
    expect(items.map((item) => item.id)).toEqual([
      'turning-point',
      'contract-expiring',
      'scout-offers',
      'camp-available',
    ]);
  });

  it('flags overloaded hypercarry pools in KEL and rewards 1 hypercarry + 2 flex picks', () => {
    const base = createGame('캐리 프로', '이터니티', '일반 유저', '하이퍼캐리', '쇼이치');
    const flexPool = evaluatePoolFlexibility({
      ...base,
      careerLeague: 'KEL',
      experimentPool: ['쇼이치', '헤이즈', '아야'],
    });
    expect(flexPool.status).toBe('balanced-flex');

    const overloadedGame = {
      ...base,
      careerLeague: 'KEL' as const,
      experimentPool: ['쇼이치', '이바', '타지아'],
    };
    expect(evaluatePoolFlexibility(overloadedGame).status).toBe('overloaded');
    expect(collectActionNeeded(overloadedGame).map((item) => item.id)).toContain('hypercarry-pool-overload');
  });
});
