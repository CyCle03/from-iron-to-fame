import { describe, expect, it } from 'vitest';
import type { TournamentResult } from './tournament';
import { buildTournamentHighlights } from './tournamentHighlights';

const sampleResult = (overrides: Partial<TournamentResult> = {}): TournamentResult => ({
  kind: 'masters',
  champion: '루미아 웨이브',
  playerPlace: 1,
  circuitPoints: 100,
  modifiers: { meta: 5, mastery: 4.5, roster: 9.2 },
  note: '체크포인트 라운드 최종 생존',
  rounds: [
    { round: 1, pick: '유키', place: 2, checkpoint: false, eligible: false, banned: [] },
    { round: 5, pick: '유키', place: 3, checkpoint: true, eligible: true, banned: ['아야'] },
    { round: 6, pick: '재키', place: 1, checkpoint: true, eligible: true, banned: ['아야', '쇼이치'] },
  ],
  ...overrides,
});

describe('buildTournamentHighlights', () => {
  it('extracts opening, checkpoint, and final highlights in round order', () => {
    const highlights = buildTournamentHighlights(sampleResult());

    expect(highlights).toHaveLength(3);
    expect(highlights.map((item) => item.phase)).toEqual(['오프닝', '체크포인트', '파이널']);
    expect(highlights[0].title).toContain('기선 제압');
    expect(highlights[1].title).toContain('5R 체크포인트');
    expect(highlights[2].title).toContain('대회 우승');
  });

  it('returns an empty list when rounds are empty', () => {
    expect(buildTournamentHighlights(sampleResult({ rounds: [] }))).toEqual([]);
  });
});
