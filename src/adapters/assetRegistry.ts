import type { Rank, Role } from '../engine/game';

export type ExperimentVisualAsset = {
  experiment: string;
  imageUrl: string | null;
  monogram: string;
  accentColor: string;
};

export type RankVisualAsset = {
  rank: Rank;
  iconUrl: string | null;
  accentColor: string;
};

const ROLE_ACCENTS: Record<Role, string> = {
  탱커: '#58b4ff',
  '근거리 딜러': '#ff765d',
  '원거리 딜러': '#f4bd55',
  '스킬 증폭 딜러': '#b388ff',
  서포터: '#62d9a8',
  하이퍼캐리: '#ff5f9e',
};

const RANK_ACCENTS: Record<Rank, string> = {
  아이언: '#8e96a8',
  브론즈: '#c78a62',
  실버: '#b9c6db',
  골드: '#f4bd55',
  플래티넘: '#5bd3c7',
  다이아몬드: '#6ca8ff',
  메테오라이트: '#b388ff',
  미스릴: '#7ee8be',
  데미갓: '#ff9666',
  이터니티: '#ff5f9e',
};

const experimentPortraitUrls = new Map<string, string>();
const rankIconUrls = new Map<Rank, string>();

/**
 * Register official Eternal Return portrait URLs (e.g. from LumiA. Worlds resource portal).
 * Unregistered experiments automatically fall back to monogram + role accent color.
 */
export function registerExperimentPortraits(entries: Record<string, string>): void {
  for (const [experiment, url] of Object.entries(entries)) {
    if (url.trim()) experimentPortraitUrls.set(experiment, url.trim());
  }
}

export function registerRankIcons(entries: Partial<Record<Rank, string>>): void {
  for (const [rank, url] of Object.entries(entries) as [Rank, string | undefined][]) {
    if (url?.trim()) rankIconUrls.set(rank, url.trim());
  }
}

export function getExperimentAsset(experiment: string, role?: Role | null): ExperimentVisualAsset {
  return {
    experiment,
    imageUrl: experimentPortraitUrls.get(experiment) ?? null,
    monogram: experiment.slice(0, 1) || '?',
    accentColor: role ? ROLE_ACCENTS[role] : '#f4bd55',
  };
}

export function getRankAsset(rank: Rank): RankVisualAsset {
  return {
    rank,
    iconUrl: rankIconUrls.get(rank) ?? null,
    accentColor: RANK_ACCENTS[rank] ?? '#f4bd55',
  };
}
