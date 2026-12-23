import { describe, expect, it } from 'vitest';
import { createGame } from './game';
import { createSeededRandom } from './random';
import {
  buildDailyRoster,
  canEnterSuperMastersPhase,
  canFinishSuperMasters,
  finishSuperMasters,
  playSuperMastersPhase,
} from './superMastersProgress';

describe('super masters progression', () => {
  it('allows KEL teams to enter directly at Survival Stage with a 4-member daily roster', () => {
    const game = createGame('슈퍼리거', '이터니티', '피지컬 괴물', '유키');
    game.teamName = 'KEL 타이거즈';
    game.careerLeague = 'KEL';
    game.teamMembers = [
      ...game.teamMembers,
      {
        nickname: '서브원',
        experiment: '아야',
        role: '원거리 딜러',
        skill: 75,
        form: 80,
        fatigue: 5,
        starter: false,
      },
    ];

    expect(canEnterSuperMastersPhase(game)).toBe(true);
    expect(buildDailyRoster(game)).toHaveLength(4);

    const rng = createSeededRandom(20261223);
    const phase1 = playSuperMastersPhase(game, rng);
    expect(phase1.tournamentResult?.kind).toBe('superMasters');
    expect(phase1.game.superMasters?.kelDirectSeed).toBe(true);
    expect(phase1.game.superMasters?.phase).toBe(1);
    expect(phase1.game.competitionHistory[0]?.kind).toBe('슈퍼 마스터즈');
  });

  it('completes 2 phases and resolves the Season Final', () => {
    const game = createGame('마스터 도전자', '데미갓', '이론 분석가', '아야');
    game.rp = 8400;
    game.teamName = '루미아 챌린저스';
    game.careerLeague = '마스터즈';

    const rng = createSeededRandom(777);
    const phase1 = playSuperMastersPhase(game, rng);
    expect(canFinishSuperMasters(phase1.game)).toBe(false);

    const phase2 = playSuperMastersPhase(phase1.game, rng);
    expect(phase2.game.superMasters?.phase).toBe(2);
    expect(phase2.game.superMasters?.kelDirectSeed).toBe(false);
    expect(canFinishSuperMasters(phase2.game)).toBe(true);

    const finalStep = finishSuperMasters(phase2.game, rng);
    expect(finalStep.game.superMasters?.champion).toBeTruthy();
    expect(finalStep.game.superMasters?.stageReached).toBe('파이널');
    expect(canEnterSuperMastersPhase(finalStep.game)).toBe(false);
    expect(canFinishSuperMasters(finalStep.game)).toBe(false);
  });
});
