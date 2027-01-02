import { backgrounds, type Background, type Role, type StatKey } from './game';

export const CORE_MATCH_STATS: readonly StatKey[] = [
  'physical',
  'combat',
  'macro',
  'judgement',
  'teamwork',
  'focus',
] as const;

export const SUPPORT_STATS: readonly StatKey[] = ['mental', 'adaptability'] as const;

export type StatGuideEntry = {
  key: StatKey;
  tier: 'core' | 'support';
  summary: string;
};

export const STAT_GUIDE: Record<StatKey, StatGuideEntry> = {
  physical: { key: 'physical', tier: 'core', summary: '교전 조작과 킬 결정력 · 랭크/대회 핵심' },
  combat: { key: 'combat', tier: 'core', summary: '한타 수행과 대미지 교환 · 랭크/대회 핵심' },
  macro: { key: 'macro', tier: 'core', summary: '동선 설계와 오브젝트 운영 · 랭크/대회 핵심' },
  judgement: { key: 'judgement', tier: 'core', summary: '교전 개시·이탈 상황 판단 · 랭크/대회 핵심' },
  teamwork: { key: 'teamwork', tier: 'core', summary: '3인 스쿼드 호흡과 합류 · 랭크/대회 핵심' },
  focus: { key: 'focus', tier: 'core', summary: '후반 집중력과 포지셔닝 · 랭크/대회 핵심' },
  mental: { key: 'mental', tier: 'support', summary: '연패 방어와 컨디션 안정 · 종합 OVR 보조' },
  adaptability: { key: 'adaptability', tier: 'support', summary: '메타 변화·실험체 풀 대응 · 종합 OVR 보조' },
};

export type RoleStatProfile = {
  primary: readonly [StatKey, StatKey];
  secondary: StatKey;
  reason: string;
};

export const ROLE_STAT_PROFILES: Record<Role, RoleStatProfile> = {
  탱커: {
    primary: ['teamwork', 'judgement'],
    secondary: 'macro',
    reason: '전선 개시와 아군 합류를 맞추는 팀워크·판단이 핵심입니다.',
  },
  '근거리 딜러': {
    primary: ['combat', 'physical'],
    secondary: 'judgement',
    reason: '근접 진입과 난전 돌파를 이끄는 교전·피지컬이 핵심입니다.',
  },
  '원거리 딜러': {
    primary: ['physical', 'focus'],
    secondary: 'combat',
    reason: '지속 화력과 포지셔닝을 유지하는 피지컬·집중력이 핵심입니다.',
  },
  '스킬 증폭 딜러': {
    primary: ['judgement', 'combat'],
    secondary: 'focus',
    reason: '스킬 연계 각과 순간 화력을 여는 판단·교전이 핵심입니다.',
  },
  서포터: {
    primary: ['teamwork', 'macro'],
    secondary: 'judgement',
    reason: '아군 보호와 합류 동선을 설계하는 팀워크·운영이 핵심입니다.',
  },
  하이퍼캐리: {
    primary: ['physical', 'focus'],
    secondary: 'combat',
    reason: '팀 자원을 후반 화력으로 바꾸는 피지컬·집중력이 핵심입니다.',
  },
};

export type StartingFocusRecommendation = {
  focus: [StatKey, StatKey];
  rolePrimary: readonly [StatKey, StatKey];
  weaknessStat: StatKey | null;
  reason: string;
};

const CORE_MATCH_STAT_SET = new Set<StatKey>(CORE_MATCH_STATS);

const STAT_LABEL_KO: Record<StatKey, string> = {
  physical: '피지컬',
  combat: '교전',
  macro: '운영',
  judgement: '판단',
  teamwork: '팀워크',
  mental: '멘탈',
  focus: '집중력',
  adaptability: '적응력',
};

export function recommendStartingFocus(role: Role, background: Background): StartingFocusRecommendation {
  const profile = ROLE_STAT_PROFILES[role];
  const [primaryA, primaryB] = profile.primary;
  const buffs = backgrounds[background].buffs;
  const negativeEntries = (Object.entries(buffs) as [StatKey, number][])
    .filter(([, delta]) => delta < 0)
    .sort((a, b) => {
      if (a[1] !== b[1]) return a[1] - b[1];
      const aRoleHit = profile.primary.includes(a[0]) ? 1 : 0;
      const bRoleHit = profile.primary.includes(b[0]) ? 1 : 0;
      if (aRoleHit !== bRoleHit) return bRoleHit - aRoleHit;
      const aCore = CORE_MATCH_STAT_SET.has(a[0]) ? 1 : 0;
      const bCore = CORE_MATCH_STAT_SET.has(b[0]) ? 1 : 0;
      return bCore - aCore;
    });

  const weakness = negativeEntries[0] ?? null;

  if (weakness) {
    const [weakKey, weakDelta] = weakness;
    const focus: [StatKey, StatKey] = weakKey === primaryA ? [primaryA, primaryB] : [primaryA, weakKey];
    return {
      focus,
      rolePrimary: profile.primary,
      weaknessStat: weakKey,
      reason:
        weakKey === primaryA
          ? `${role} 핵심이자 ${background} 약점(${STAT_LABEL_KO[weakKey]} ${weakDelta})을 우선 보완하고 ${STAT_LABEL_KO[primaryB]}을 함께 키웁니다.`
          : `${role} 핵심(${STAT_LABEL_KO[primaryA]})을 살리면서 ${background} 약점(${STAT_LABEL_KO[weakKey]} ${weakDelta})을 보완하는 조합입니다.`,
    };
  }

  const positiveEntries = (Object.entries(buffs) as [StatKey, number][]).filter(([, delta]) => delta > 0);
  const strengthText = positiveEntries.map(([key, delta]) => `${STAT_LABEL_KO[key]} +${delta}`).join('·');

  return {
    focus: [primaryA, primaryB],
    rolePrimary: profile.primary,
    weaknessStat: null,
    reason: strengthText
      ? `${background} 강점(${strengthText})을 바탕으로 ${role} 핵심(${STAT_LABEL_KO[primaryA]}·${STAT_LABEL_KO[primaryB]})을 집중 육성합니다.`
      : `${background}의 균등한 출발선에서 ${role} 핵심(${STAT_LABEL_KO[primaryA]}·${STAT_LABEL_KO[primaryB]})을 우선 육성합니다.`,
  };
}
