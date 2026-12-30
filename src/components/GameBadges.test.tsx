// @vitest-environment jsdom
import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { RoleIcon, TierEmblem } from './GameBadges';
import { ranks, type Role } from '../engine/game';

describe('GameBadges', () => {
  it('renders an SVG emblem for every rank tier', () => {
    for (const rank of ranks) {
      const { container } = render(<TierEmblem rank={rank} size={24} />);
      expect(container.querySelector('svg.tier-emblem')).not.toBeNull();
    }
  });

  it('renders an SVG icon for every role', () => {
    const roles: Role[] = ['탱커', '근거리 딜러', '원거리 딜러', '스킬 증폭 딜러', '서포터', '하이퍼캐리'];
    for (const role of roles) {
      const { container } = render(<RoleIcon role={role} size={16} />);
      expect(container.querySelector('svg.role-icon')).not.toBeNull();
    }
  });
});
