import { describe, expect, it } from 'vitest';
import { createGame } from './game';
import { createSeededRandom } from './random';
import { evaluateMastersRival } from './rivalTracker';

describe('evaluateMastersRival', () => {
  it('returns null before Masters phases begin', () => {
    const game = createGame(
      '신인',
      '아이언',
      '일반 유저',
      '근거리 딜러',
      '유키',
      ['physical', 'macro'],
      createSeededRandom(2),
    );
    expect(evaluateMastersRival(game)).toBeNull();
  });

  it('identifies the closest rival and cutline gap during Masters', () => {
    const game = createGame(
      '에이스',
      '데미갓',
      '일반 유저',
      '원거리 딜러',
      '리오',
      ['physical', 'combat'],
      createSeededRandom(8),
    );
    game.mastersPhase = 2;
    game.mastersSeason.standings = [
      {
        id: 'ai-1',
        name: '루나 크루',
        rating: 85,
        points: 720,
        wins: 2,
        phasePlaces: [1, 1],
        qualification: null,
      },
      {
        id: 'player',
        name: '내 팀',
        rating: 82,
        points: 640,
        wins: 1,
        phasePlaces: [2, 2],
        qualification: null,
      },
      {
        id: 'ai-2',
        name: '네온 폭스',
        rating: 78,
        points: 510,
        wins: 0,
        phasePlaces: [3, 4],
        qualification: null,
      },
    ];

    const summary = evaluateMastersRival(game);
    expect(summary).not.toBeNull();
    expect(summary?.playerRank).toBe(2);
    expect(summary?.rivalName).toBe('루나 크루');
    expect(summary?.status).toBe('chasing');
    expect(summary?.gap).toBe(-80);
  });
});
