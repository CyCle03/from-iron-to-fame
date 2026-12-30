import { describe, expect, it } from 'vitest';
import { createGame } from './game';
import { generateEsportsNews } from './esportsNews';
import { createSeededRandom } from './random';

describe('generateEsportsNews', () => {
  it('generates at least 2 deterministic headlines including current season meta', () => {
    const game = createGame(
      '테스트신인',
      '아이언',
      '일반 유저',
      '근거리 딜러',
      '유키',
      ['physical', 'macro'],
      createSeededRandom(7),
    );
    const items = generateEsportsNews(game);
    expect(items.length).toBeGreaterThanOrEqual(2);
    expect(items.some((item) => item.tag === '메타')).toBe(true);
  });

  it('surfaces scout offers when present', () => {
    const game = createGame(
      '스카우트후보',
      '미스릴',
      '일반 유저',
      '원거리 딜러',
      '리오',
      ['physical', 'combat'],
      createSeededRandom(11),
    );
    game.scoutOffers = [
      { team: '루미아 프라임', league: '마스터즈', seasonsRemaining: 2, salary: 1400, signingBonus: 500 },
    ];
    const items = generateEsportsNews(game);
    expect(items.some((item) => item.id === 'news-scout' && item.headline.includes('루미아 프라임'))).toBe(
      true,
    );
  });
});
