import { careerTotals, majorTitleCount, type Game } from './game';
import { seasonQualificationRp } from './careerRules';

export type MilestoneCategory = 'rank' | 'competition' | 'growth' | 'legacy';
export type MilestoneTier = 'bronze' | 'silver' | 'gold' | 'mythic';

export type CareerMilestone = {
  id: string;
  category: MilestoneCategory;
  tier: MilestoneTier;
  icon: string;
  title: string;
  description: string;
  unlocked: boolean;
  progressText: string;
};

export type MilestoneSummary = {
  items: CareerMilestone[];
  unlockedCount: number;
  totalCount: number;
  percent: number;
};

export function evaluateMilestones(game: Game): MilestoneSummary {
  const totals = careerTotals(game);
  const peakRp = Math.max(game.rp, seasonQualificationRp(game));
  const maxStat = Math.max(...Object.values(game.stats));
  const maxMastery = Math.max(0, ...Object.values(game.mastery));
  const majorTitles = majorTitleCount(game);
  const careerSeasons = Math.max(1, game.season - 10);

  const hasRankWin =
    game.matches.some((match) => match.place === 1) || (game.lastSeasonSummary?.wins ?? 0) > 0;
  const hasKegWin = game.competitionHistory.some((r) => r.kind === '지역 컵' && r.place === 1);
  const hasMastersWin = game.competitionHistory.some(
    (r) => (r.kind === '마스터즈' || r.kind === '시즌 파이널' || r.kind === '슈퍼 마스터즈') && r.place === 1,
  );
  const hasKelAppearance =
    game.careerLeague === 'KEL' || game.competitionHistory.some((r) => r.kind === 'KEL');
  const hasKelWin = game.competitionHistory.some((r) => r.kind === 'KEL' && r.place === 1);
  const hasStars = game.starsSelections > 0 || game.hallOfFameHonors.includes('스타즈');
  const hasHeroes = game.hallOfFameHonors.includes('히어로즈');
  const hasHonors = game.hallOfFameHonors.includes('아너스');

  const items: CareerMilestone[] = [
    // Rank
    {
      id: 'first-rank-win',
      category: 'rank',
      tier: 'bronze',
      icon: '🥇',
      title: '첫 최종 생존',
      description: '랭크 경기에서 1위를 기록하세요.',
      unlocked: hasRankWin,
      progressText: hasRankWin ? '달성 완료' : '랭크 1위 도전 중',
    },
    {
      id: 'reach-mithril',
      category: 'rank',
      tier: 'silver',
      icon: '💎',
      title: '미스릴 돌파',
      description: '7,600 RP 이상 달성해 전국대회 자격을 얻으세요.',
      unlocked: peakRp >= 7600,
      progressText:
        peakRp >= 7600 ? `${peakRp.toLocaleString()} RP` : `${peakRp.toLocaleString()} / 7,600 RP`,
    },
    {
      id: 'reach-demigod',
      category: 'rank',
      tier: 'gold',
      icon: '🔥',
      title: '데미갓 등극',
      description: '8,400 RP 이상 달성해 마스터즈 최상위권에 오르세요.',
      unlocked: peakRp >= 8400,
      progressText:
        peakRp >= 8400 ? `${peakRp.toLocaleString()} RP` : `${peakRp.toLocaleString()} / 8,400 RP`,
    },
    {
      id: 'reach-eternity',
      category: 'rank',
      tier: 'mythic',
      icon: '👑',
      title: '이터니티 입성',
      description: '9,600 RP 이상 서버 최정상 티어에 도달하세요.',
      unlocked: peakRp >= 9600,
      progressText:
        peakRp >= 9600 ? `${peakRp.toLocaleString()} RP` : `${peakRp.toLocaleString()} / 9,600 RP`,
    },

    // Competition
    {
      id: 'keg-champion',
      category: 'competition',
      tier: 'bronze',
      icon: '🏅',
      title: '전국 아마추어 제패',
      description: '대통령배 KeG 무대에서 우승을 차지하세요.',
      unlocked: hasKegWin,
      progressText: hasKegWin ? 'KeG 우승 기록 보유' : `통산 대회 ${totals.events}회 참가`,
    },
    {
      id: 'masters-champion',
      category: 'competition',
      tier: 'gold',
      icon: '🏆',
      title: '마스터즈 정상',
      description: '마스터즈 페이즈·시즌 파이널·슈퍼 마스터즈에서 우승하세요.',
      unlocked: hasMastersWin,
      progressText: hasMastersWin ? `통산 우승 ${totals.wins}회` : '마스터즈 우승 도전 중',
    },
    {
      id: 'kel-debut',
      category: 'competition',
      tier: 'silver',
      icon: '🏟️',
      title: 'KEL 1부 무대 데뷔',
      description: '최상위 지역 연고 리그 KEL 4인 로스터에 합류하세요.',
      unlocked: hasKelAppearance,
      progressText: hasKelAppearance ? 'KEL 등록 이력 보유' : `현재 ${game.careerLeague}`,
    },
    {
      id: 'kel-champion',
      category: 'competition',
      tier: 'mythic',
      icon: '⚡',
      title: 'KEL 챔피언',
      description: 'KEL 공식 일정에서 1위를 차지해 정상에 서세요.',
      unlocked: hasKelWin,
      progressText: hasKelWin ? `메이저 트로피 ${majorTitles}개` : 'KEL 우승 도전 중',
    },

    // Growth
    {
      id: 'mastery-artisan',
      category: 'growth',
      tier: 'silver',
      icon: '🎯',
      title: '실험체 장인',
      description: '단일 실험체 숙련도 85 이상에 도달하세요.',
      unlocked: maxMastery >= 85,
      progressText: `${maxMastery} / 85`,
    },
    {
      id: 's-grade-stat',
      category: 'growth',
      tier: 'gold',
      icon: '📈',
      title: 'S등급 에이스',
      description: '핵심 능력치 중 하나 이상을 85(S등급)까지 육성하세요.',
      unlocked: maxStat >= 85,
      progressText: `최고 능력치 ${maxStat} / 85`,
    },
    {
      id: 'full-gear',
      category: 'growth',
      tier: 'bronze',
      icon: '🎧',
      title: '프로 장비 세팅',
      description: '커리어 장비를 4종 이상 구매·장착하세요.',
      unlocked: game.equipment.length >= 4,
      progressText: `${game.equipment.length} / 4 장착`,
    },
    {
      id: 'veteran-career',
      category: 'growth',
      tier: 'silver',
      icon: '⏳',
      title: '베테랑 프로게이머',
      description: '10시즌 이상 커리어를 이어가세요.',
      unlocked: careerSeasons >= 10,
      progressText: `${careerSeasons} / 10시즌`,
    },

    // Legacy
    {
      id: 'fame-star',
      category: 'legacy',
      tier: 'silver',
      icon: '✨',
      title: '루미아의 간판 스타',
      description: '인지도 70 이상을 달성해 팬들의 주목을 받으세요.',
      unlocked: game.fame >= 70,
      progressText: `인지도 ${game.fame} / 70`,
    },
    {
      id: 'hof-stars',
      category: 'legacy',
      tier: 'gold',
      icon: '🌟',
      title: '명예의 전당 · 스타즈',
      description: '연간 팬 투표 부문 스타즈에 선정되세요.',
      unlocked: hasStars,
      progressText: hasStars ? `통산 ${Math.max(1, game.starsSelections)}회 선정` : '미선정',
    },
    {
      id: 'hof-heroes',
      category: 'legacy',
      tier: 'gold',
      icon: '🛡️',
      title: '명예의 전당 · 히어로즈',
      description: '메이저 우승 3회 업적으로 히어로즈에 오르세요.',
      unlocked: hasHeroes,
      progressText: hasHeroes ? '히어로즈 선정 완료' : `메이저 우승 ${majorTitles}/3`,
    },
    {
      id: 'hof-honors',
      category: 'legacy',
      tier: 'mythic',
      icon: '🏛️',
      title: '명예의 전당 · 아너스',
      description: '은퇴 후 영구 헌액 심사를 통과해 전설로 남으세요.',
      unlocked: hasHonors,
      progressText: hasHonors ? '영구 헌액 완료' : '은퇴 후 심사 가능',
    },
  ];

  const unlockedCount = items.filter((item) => item.unlocked).length;
  const totalCount = items.length;
  return {
    items,
    unlockedCount,
    totalCount,
    percent: Math.round((unlockedCount / totalCount) * 100),
  };
}
