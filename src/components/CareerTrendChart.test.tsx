// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { CareerTrendChart } from './CareerTrendChart';

describe('CareerTrendChart', () => {
  it('renders an SVG momentum chart for recent matches', () => {
    render(
      <CareerTrendChart
        matches={[
          { name: '유키', place: 1, kills: 6, tk: 10, rp: 85, fee: 20 },
          { name: '유키', place: 4, kills: 2, tk: 5, rp: 15, fee: 20 },
          { name: '유키', place: 2, kills: 4, tk: 8, rp: 55, fee: 20 },
        ]}
      />,
    );
    expect(screen.getByRole('img', { name: /누적 RP 변동 추이/ })).toBeTruthy();
    expect(screen.getByText('+155 RP')).toBeTruthy();
  });

  it('returns null when fewer than 2 matches exist', () => {
    const { container } = render(
      <CareerTrendChart matches={[{ name: '유키', place: 1, kills: 5, tk: 9, rp: 80, fee: 10 }]} />,
    );
    expect(container.firstChild).toBeNull();
  });
});
