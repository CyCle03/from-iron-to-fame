import { hasExperimentTag, hyperCarryTankers, roleForExperiment, type Game, type Role } from './game';

export type SquadMemberSlot = {
  name: string;
  experiment: string;
  role: Role | null;
  isPlayer: boolean;
  metaFit: boolean;
};

export type SynergyTrait = {
  id: string;
  label: string;
  detail: string;
  active: boolean;
  bonusText?: string;
};

export type SquadSynergySummary = {
  members: SquadMemberSlot[];
  traits: SynergyTrait[];
  activeCount: number;
};

export function evaluateSquadSynergy(game: Game): SquadSynergySummary {
  const strongRoles = game.seasonMeta.strongRoles;
  const isMetaFit = (role: Role | null): boolean => Boolean(role && strongRoles.includes(role));

  const playerRole: Role | null = game.role ?? roleForExperiment(game.main) ?? null;

  const members: SquadMemberSlot[] = [
    {
      name: game.name,
      experiment: game.main,
      role: playerRole,
      isPlayer: true,
      metaFit: isMetaFit(playerRole),
    },
  ];

  if (game.teamMembers.length > 0) {
    const starters = game.teamMembers.filter((m) => m.starter).slice(0, 2);
    for (const teammate of starters) {
      const role: Role | null = teammate.role ?? null;
      members.push({
        name: teammate.nickname,
        experiment: teammate.experiment,
        role,
        isPlayer: false,
        metaFit: isMetaFit(role),
      });
    }
  } else {
    const pairCount = Math.min(game.teammateExperiments.length, game.teammateRoles.length, 2);
    for (let i = 0; i < pairCount; i += 1) {
      const role: Role | null = game.teammateRoles[i] ?? null;
      members.push({
        name: `팀원 ${i + 1}`,
        experiment: game.teammateExperiments[i] ?? '',
        role,
        isPlayer: false,
        metaFit: isMetaFit(role),
      });
    }
  }

  const metaActive = Boolean(playerRole && strongRoles.includes(playerRole));
  const teammateRoles = game.teammateRoles;
  const teammateExperiments = game.teammateExperiments;
  const hasSupporter = teammateRoles.includes('서포터');
  const noArdaTeammate = !teammateExperiments.includes('아르다');
  const isHyperCarryMain = hasExperimentTag(game.main, '하이퍼캐리');
  const hasProtectorTanker = teammateExperiments.some((experiment) => hyperCarryTankers.includes(experiment));

  let compTrait: SynergyTrait;
  if (game.main === '아르다' && teammateRoles.includes('탱커') && teammateRoles.includes('근거리 딜러')) {
    compTrait = {
      id: 'comp',
      label: '아르다 시너지',
      detail: '아르다 + 탱커 + 근거리 딜러',
      active: true,
      bonusText: '활성',
    };
  } else if (isHyperCarryMain && hasSupporter && noArdaTeammate && hasProtectorTanker) {
    compTrait = {
      id: 'comp',
      label: '강화 캐리 조합',
      detail: '하이퍼캐리 + 서포터 + 보호 탱커',
      active: true,
      bonusText: '보호+서폿',
    };
  } else if (isHyperCarryMain && hasSupporter && noArdaTeammate) {
    compTrait = {
      id: 'comp',
      label: '캐리 조합',
      detail: '하이퍼캐리 + 서포터',
      active: true,
      bonusText: '서폿 동행',
    };
  } else {
    compTrait = {
      id: 'comp',
      label: '스쿼드 조합',
      detail: '표준 조합',
      active: false,
      bonusText: '표준',
    };
  }

  const duoActive = Boolean(game.duoSynergy);
  const signatureActive = Boolean(game.signatureComp);
  const distinctRoles = new Set(
    members.map((member) => member.role).filter((role): role is Role => role !== null),
  ).size;
  const roleBalanceActive = distinctRoles >= 3;

  const traits: SynergyTrait[] = [
    {
      id: 'meta',
      label: '패치 메타',
      detail: game.seasonMeta.name,
      active: metaActive,
      bonusText: metaActive ? '+5' : '비적합',
    },
    compTrait,
    {
      id: 'duo',
      label: '2인 시너지',
      detail: game.duoSynergy ?? '미발동',
      active: duoActive,
      ...(duoActive ? { bonusText: '활성' } : {}),
    },
    {
      id: 'signature',
      label: '시그니처',
      detail: game.signatureComp ?? '일반 조합',
      active: signatureActive,
      ...(signatureActive ? { bonusText: '대회 조합' } : {}),
    },
    {
      id: 'roleBalance',
      label: '역할 밸런스',
      detail: roleBalanceActive ? '3역할 균형 조합' : '역할 중복 구성',
      active: roleBalanceActive,
      bonusText: `${distinctRoles}/3`,
    },
  ];

  return {
    members,
    traits,
    activeCount: traits.filter((trait) => trait.active).length,
  };
}
