// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { createGame } from '../engine/game';
import { createSeededRandom } from '../engine/random';
import { RankRecords } from './RankRecords';

describe('RankRecords', () => {
  it('filters competition history by category and wins', async () => {
    const user = userEvent.setup();
    const game = createGame(
      '필터선수',
      '미스릴',
      '일반 유저',
      '근거리 딜러',
      '유키',
      ['physical', 'macro'],
      createSeededRandom(5),
    );
    game.competitionHistory = [
      { season: 3, kind: 'KEL', stage: 7, place: 1, points: 400 },
      { season: 2, kind: '마스터즈', stage: 1, place: 4, points: 245 },
      { season: 1, kind: '지역 컵', stage: 2, place: 2, points: 0 },
    ];

    render(<RankRecords game={game} />);

    expect(screen.getByText(/S3 KEL 7/)).toBeTruthy();
    expect(screen.getByText(/S2 마스터즈 1/)).toBeTruthy();

    await user.click(screen.getByRole('button', { name: '우승만' }));
    expect(screen.getByText(/S3 KEL 7/)).toBeTruthy();
    expect(screen.queryByText(/S2 마스터즈 1/)).toBeNull();

    await user.click(screen.getByRole('button', { name: 'KeG' }));
    expect(screen.getByText(/S1 지역 컵 2/)).toBeTruthy();
    expect(screen.queryByText(/S3 KEL 7/)).toBeNull();
  });
});
