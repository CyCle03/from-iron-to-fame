// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { createGame } from '../engine/game';
import { createSeededRandom } from '../engine/random';
import { MilestoneShelf } from './MilestoneShelf';

describe('MilestoneShelf', () => {
  it('displays overall milestone progress and filters unlocked items', async () => {
    const user = userEvent.setup();
    const game = createGame(
      '도전자',
      '미스릴',
      '일반 유저',
      '근거리 딜러',
      '유키',
      ['physical', 'macro'],
      createSeededRandom(4),
    );
    game.rp = 7700;

    render(<MilestoneShelf game={game} />);

    expect(screen.getByText(/커리어 업적 진열장 \(1\/16\)/)).toBeTruthy();
    await user.click(screen.getByRole('button', { name: '달성만' }));
    expect(screen.getByText('미스릴 돌파')).toBeTruthy();
    expect(screen.queryByText('이터니티 입성')).toBeNull();
  });
});
