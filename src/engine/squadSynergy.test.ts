import { describe, expect, it } from 'vitest';
import { createGame, hyperCarryTankers, type Game } from './game';
import { evaluateSquadSynergy } from './squadSynergy';

function makeGame(overrides: Partial<Game>): Game {
  return {
    ...createGame('테스터', '골드', '일반 유저', '하이퍼캐리', '쇼이치'),
    ...overrides,
  };
}

describe('evaluateSquadSynergy', () => {
  it('activates meta fit and hypercarry protection support synergy', () => {
    const protector = hyperCarryTankers[0] ?? '마이';
    const game = makeGame({
      name: '메타 캐리',
      main: '쇼이치',
      role: '하이퍼캐리',
      seasonMeta: {
        season: 11,
        name: '하이퍼캐리 메타',
        description: '테스트용 메타',
        strongRoles: ['하이퍼캐리'],
      },
      teamMembers: [
        {
          nickname: '서포터형',
          experiment: '레니',
          role: '서포터',
          skill: 80,
          form: 80,
          fatigue: 20,
          starter: true,
        },
        {
          nickname: '보호탱커형',
          experiment: protector,
          role: '탱커',
          skill: 80,
          form: 80,
          fatigue: 20,
          starter: true,
        },
      ],
      teammateRoles: ['서포터', '탱커'],
      teammateExperiments: ['레니', protector],
      signatureComp: '마이 · 레니 · 쇼이치',
      duoSynergy: '쇼이치 · 레니',
    });

    const summary = evaluateSquadSynergy(game);
    const traits = new Map(summary.traits.map((trait) => [trait.id, trait]));

    expect(summary.members).toHaveLength(3);
    expect(summary.members[0]).toMatchObject({
      name: '메타 캐리',
      experiment: '쇼이치',
      role: '하이퍼캐리',
      isPlayer: true,
      metaFit: true,
    });
    expect(traits.get('meta')).toMatchObject({ active: true, bonusText: '+5' });
    expect(traits.get('comp')).toMatchObject({
      label: '강화 캐리 조합',
      active: true,
      bonusText: '보호+서폿',
    });
    expect(traits.get('roleBalance')).toMatchObject({ active: true, bonusText: '3/3' });
    expect(summary.activeCount).toBe(5);
  });

  it('reports inactive traits cleanly for a non-meta standard squad', () => {
    const game = makeGame({
      name: '표준 테스터',
      main: '현우',
      role: '탱커',
      seasonMeta: {
        season: 11,
        name: '서포터 메타',
        description: '테스트용 비메타',
        strongRoles: ['서포터'],
      },
      teamMembers: [],
      teammateRoles: ['탱커', '탱커'],
      teammateExperiments: ['매그너스', '쇼우'],
      signatureComp: null,
      duoSynergy: null,
    });

    const summary = evaluateSquadSynergy(game);
    const traits = new Map(summary.traits.map((trait) => [trait.id, trait]));

    expect(summary.members).toHaveLength(3);
    expect(summary.members.every((member) => !member.metaFit)).toBe(true);
    expect(traits.get('meta')).toMatchObject({ active: false, bonusText: '비적합' });
    expect(traits.get('comp')).toMatchObject({ active: false, bonusText: '표준' });
    expect(traits.get('roleBalance')).toMatchObject({ active: false, bonusText: '1/3' });
    expect(summary.activeCount).toBe(0);
  });
});
