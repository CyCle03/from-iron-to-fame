import {
  canReceiveHallHonor,
  hypercarryPoolCount,
  kelPoolFlexibilityModifier,
  roleExperiments,
  roleForExperiment,
  SEASON_CAMP_LIMIT,
  seasonCampPurchases,
  type Game,
  type Role,
} from './game';

export type StatGrade = 'S' | 'A' | 'B' | 'C' | 'D';

export function statGrade(value: number): StatGrade {
  if (value >= 85) return 'S';
  if (value >= 72) return 'A';
  if (value >= 58) return 'B';
  if (value >= 44) return 'C';
  return 'D';
}

const LEAGUE_BENCHMARKS: Record<Game['careerLeague'], number> = {
  솔로: 42,
  아마추어: 54,
  마스터즈: 68,
  KEL: 80,
};

export function leagueBenchmarkStat(league: Game['careerLeague']): number {
  return LEAGUE_BENCHMARKS[league];
}

export type PatchNotesSummary = {
  season: number;
  metaName: string;
  description: string;
  buffedRoles: Role[];
  otherRoles: Role[];
  poolFitCount: number;
  poolTotal: number;
};

export function evaluatePatchNotes(game: Game): PatchNotesSummary {
  const allRoles = Object.keys(roleExperiments) as Role[];
  const buffedRoles = game.seasonMeta.strongRoles;
  const otherRoles = allRoles.filter((role) => !buffedRoles.includes(role));
  const poolFitCount = game.experimentPool.filter((name) => {
    const role = roleForExperiment(name);
    return Boolean(role && buffedRoles.includes(role));
  }).length;

  return {
    season: game.season,
    metaName: game.seasonMeta.name,
    description: game.seasonMeta.description,
    buffedRoles,
    otherRoles,
    poolFitCount,
    poolTotal: game.experimentPool.length,
  };
}

export type PoolFlexibilitySummary = {
  hypercarryCount: number;
  status: 'balanced-flex' | 'overloaded' | 'standard';
  label: string;
  detail: string;
};

export function evaluatePoolFlexibility(game: Game): PoolFlexibilitySummary {
  const hypercarryCount = hypercarryPoolCount(game.experimentPool);
  const mod = kelPoolFlexibilityModifier(game);
  if (hypercarryCount >= 2) {
    return {
      hypercarryCount,
      status: 'overloaded',
      label: `⚠ 하이퍼캐리 편중 (${hypercarryCount}/3)`,
      detail:
        'KEL에서는 하이퍼캐리 1명 + 스증·원거리·근거리(또는 탱커) 보조 픽으로 유연하게 구성해야 밴픽 견제를 피할 수 있습니다. (KEL 전력 -3.5)',
    };
  }
  if (hypercarryCount === 1 && mod > 0) {
    return {
      hypercarryCount,
      status: 'balanced-flex',
      label: '✓ KEL 유연 풀 (하이퍼캐리 1 + 비하이퍼캐리 2)',
      detail: '하이퍼캐리 원툴을 피해 스증·원거리·근거리·탱커 보조 픽을 갖춘 균형 풀입니다. (KEL 전력 +2)',
    };
  }
  return {
    hypercarryCount,
    status: 'standard',
    label: '표준 실험체 풀',
    detail: '메타와 조합에 맞춰 보조 실험체를 유연하게 조정할 수 있습니다.',
  };
}

export type ActionNeededTarget = '대시보드' | '팀·로스터' | '성장·상점' | '기록·명전';

export type ActionNeededItem = {
  id: string;
  label: string;
  targetTab: ActionNeededTarget;
  targetSectionId?: string;
  urgent: boolean;
};

export function collectActionNeeded(game: Game): ActionNeededItem[] {
  const items: ActionNeededItem[] = [];

  if (game.turningPointAvailable) {
    items.push({
      id: 'turning-point',
      label: '시즌 전환점 선택 대기',
      targetTab: '대시보드',
      targetSectionId: 'season-turning-point',
      urgent: true,
    });
  }

  if (game.contract && game.contract.seasonsRemaining <= 1) {
    items.push({
      id: 'contract-expiring',
      label: '계약 만료 임박 · 재계약 확인',
      targetTab: '팀·로스터',
      targetSectionId: 'contract-panel',
      urgent: true,
    });
  }

  if (game.scoutOffers.length > 0) {
    items.push({
      id: 'scout-offers',
      label: `스카우트 제안 ${game.scoutOffers.length}건`,
      targetTab: '팀·로스터',
      targetSectionId: 'contract-panel',
      urgent: false,
    });
  }

  if (canReceiveHallHonor(game, '스타즈') || canReceiveHallHonor(game, '히어로즈')) {
    items.push({
      id: 'hof-ready',
      label: '명예의 전당 심사 가능',
      targetTab: '기록·명전',
      targetSectionId: 'hall-of-fame',
      urgent: true,
    });
  }

  if (game.careerLeague === 'KEL' && hypercarryPoolCount(game.experimentPool) >= 2) {
    items.push({
      id: 'hypercarry-pool-overload',
      label: '하이퍼캐리 풀 편중 · 보조 픽 조정',
      targetTab: '팀·로스터',
      targetSectionId: 'experiment-pool',
      urgent: true,
    });
  }

  const remainingCamps = Math.max(0, SEASON_CAMP_LIMIT - seasonCampPurchases(game));
  if (remainingCamps > 0 && game.credits >= 550) {
    items.push({
      id: 'camp-available',
      label: `특별 캠프 ${remainingCamps}회 가능`,
      targetTab: '성장·상점',
      targetSectionId: 'special-camp',
      urgent: false,
    });
  }

  return items;
}
