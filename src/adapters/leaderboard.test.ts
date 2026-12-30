// @vitest-environment jsdom

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createGame, type Game } from '../engine/game';
import {
  buildLeaderboardEntry,
  calculateCareerScore,
  createLocalLeaderboardAdapter,
  loadLocalLeaderboardSync,
} from './leaderboard';

const makeGame = (overrides: Partial<Game> = {}): Game => ({
  ...createGame('테스트 선수', '골드', '일반 유저', '유키'),
  ...overrides,
});

beforeEach(() => {
  localStorage.clear();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('calculateCareerScore', () => {
  it('increases with Hall of Fame, trophies, and RP', () => {
    const base = makeGame({ rp: 1000, trophies: 0, fame: 0, hallOfFame: false });
    const baseScore = calculateCareerScore(base);

    expect(calculateCareerScore({ ...base, rp: 2000 })).toBeGreaterThan(baseScore);
    expect(calculateCareerScore({ ...base, trophies: 1 })).toBeGreaterThan(baseScore);
    expect(calculateCareerScore({ ...base, hallOfFame: true })).toBeGreaterThan(baseScore);
  });
});

describe('createLocalLeaderboardAdapter', () => {
  it('persists, sorts by score descending, and upserts matching entry IDs', async () => {
    const adapter = createLocalLeaderboardAdapter();
    const lowEntry = buildLeaderboardEntry(makeGame({ name: '루키', main: '유키', rp: 1000 }));
    const highEntry = buildLeaderboardEntry(
      makeGame({ name: '전설', main: '아야', rp: 8000, trophies: 3, hallOfFame: true }),
    );

    await adapter.submit(lowEntry);
    const sorted = await adapter.submit(highEntry);

    expect(sorted.map((entry) => entry.id)).toEqual([highEntry.id, lowEntry.id]);
    expect(loadLocalLeaderboardSync().map((entry) => entry.id)).toEqual([highEntry.id, lowEntry.id]);

    const improved = buildLeaderboardEntry(
      makeGame({ name: '전설', main: '아야', rp: 9200, trophies: 4, hallOfFame: true }),
      null,
      new Date('2026-12-30T01:00:00.000Z'),
    );
    const upserted = await adapter.submit(improved);

    expect(upserted).toHaveLength(2);
    expect(upserted[0].score).toBe(improved.score);
  });

  it('handles localStorage SecurityError without throwing', async () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('Blocked', 'SecurityError');
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('Blocked', 'SecurityError');
    });

    expect(loadLocalLeaderboardSync()).toEqual([]);
    const adapter = createLocalLeaderboardAdapter();
    const entry = buildLeaderboardEntry(makeGame());

    await expect(adapter.list()).resolves.toEqual([]);
    await expect(adapter.submit(entry)).resolves.toEqual([entry]);
  });
});
