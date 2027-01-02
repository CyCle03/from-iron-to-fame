import { hasExperimentTag, roleExperiments, type Game, type Role, type TeamMember } from './game';
import { hasUnlockedCompetitions, seasonQualificationRp } from './careerRules';
import type { RandomSource } from './random';

export type RecruitmentTier = '오픈 트라이아웃' | '지역 강호' | '명문 아마추어';

export type TeamCandidate = {
  id: string;
  teamName: string;
  tier: RecruitmentTier;
  style: string;
  salary: number;
  signingBonus: number;
  seasons: number;
  acceptChance: number;
  factors: string[];
  synergyPreview: string[];
  members: TeamMember[];
};

export type RecruitmentAttemptResult = {
  game: Game;
  accepted: boolean;
  roll: number;
};

const TEAM_NAMES_BY_TIER: Record<RecruitmentTier, readonly string[]> = {
  '오픈 트라이아웃': [
    '루미아 웨이브',
    '아일랜드 루키즈',
    '네온 스타터스',
    '포트 브레이커즈',
    '센트럴 파일럿',
  ],
  '지역 강호': ['서울 바이퍼스', '부산 펄스', '대전 크로노스', '인천 스톰', '광주 블레이즈'],
  '명문 아마추어': ['루미아 아카데미', '아스트라 챌린저스', '발키리 리저브', '에이펙스 프로젝트'],
};

const MEMBER_NICKNAMES = [
  '루미',
  '노바',
  '에코',
  '제로',
  '하운드',
  '코멧',
  '카인',
  '시온',
  '리온',
  '베가',
  '레이',
  '카이',
];

const ALL_ROLES: Role[] = ['탱커', '근거리 딜러', '원거리 딜러', '스킬 증폭 딜러', '서포터'];

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, Math.round(value)));

const pickOne = <T>(items: readonly T[], random: RandomSource): T =>
  items[Math.floor(random() * items.length)] ?? items[0];

const averagePlayerStat = (game: Game): number => {
  const values = Object.values(game.stats);
  return Math.round(values.reduce((sum, value) => sum + value, 0) / values.length);
};

function choosePartnerRoles(game: Game, random: RandomSource): [Role, Role] {
  if (hasExperimentTag(game.main, '하이퍼캐리') || game.role === '하이퍼캐리') {
    return random() < 0.7 ? ['탱커', '서포터'] : ['탱커', '스킬 증폭 딜러'];
  }
  if (game.role === '탱커') {
    return random() < 0.5 ? ['원거리 딜러', '서포터'] : ['근거리 딜러', '스킬 증폭 딜러'];
  }
  if (game.role === '서포터') {
    return random() < 0.5 ? ['탱커', '원거리 딜러'] : ['탱커', '근거리 딜러'];
  }
  const pool = ALL_ROLES.filter((role) => role !== game.role);
  const first = pickOne(pool, random);
  const second = pickOne(
    pool.filter((role) => role !== first),
    random,
  );
  return [first, second];
}

function pickExperiment(role: Role, exclude: Set<string>, random: RandomSource): string {
  const options = roleExperiments[role].filter((name) => !exclude.has(name));
  const chosen = pickOne(options.length ? options : roleExperiments[role], random);
  exclude.add(chosen);
  return chosen;
}

function buildSynergyPreview(game: Game, starters: TeamMember[]): string[] {
  const tags: string[] = [];
  const roles = new Set<Role>([game.role, ...starters.map((member) => member.role)]);
  if (roles.size === 3) tags.push('3역할 균형 조합');
  if (
    (hasExperimentTag(game.main, '하이퍼캐리') || game.role === '하이퍼캐리') &&
    starters.some((member) => member.role === '서포터')
  ) {
    tags.push('하이퍼캐리 보호 조합');
  }
  const metaFitCount = [game.role, ...starters.map((member) => member.role)].filter((role) =>
    game.seasonMeta.strongRoles.includes(role),
  ).length;
  if (metaFitCount >= 2) tags.push(`메타 적합 ${metaFitCount}/3`);
  if (!tags.length) tags.push('표준 스쿼드 조합');
  return tags;
}

export function generateTeamCandidates(game: Game, random: RandomSource = Math.random): TeamCandidate[] {
  const avgStat = averagePlayerStat(game);
  const fame = game.fame ?? 0;
  const qualRp = seasonQualificationRp(game);

  const highTierReady = fame >= 12 || avgStat >= 58 || qualRp >= 8400;
  const tiers: RecruitmentTier[] = highTierReady
    ? ['오픈 트라이아웃', '지역 강호', '명문 아마추어']
    : ['오픈 트라이아웃', '오픈 트라이아웃', '지역 강호'];

  const usedNames = new Set<string>();
  const combatPower = (game.stats.physical + game.stats.combat) / 2;
  const macroPower = (game.stats.macro + game.stats.judgement) / 2;
  const styleHint =
    combatPower >= macroPower + 4
      ? '교전 돌파형'
      : macroPower >= combatPower + 4
        ? '운영 중심형'
        : '밸런스형';

  return tiers.map((tier, index) => {
    const namePool = TEAM_NAMES_BY_TIER[tier].filter((name) => !usedNames.has(name));
    const teamName = pickOne(namePool.length ? namePool : TEAM_NAMES_BY_TIER[tier], random);
    usedNames.add(teamName);

    const usedExperiments = new Set<string>([game.main]);
    const usedNicknames = new Set<string>([game.name]);
    const [roleA, roleB] = choosePartnerRoles(game, random);
    const benchRole = pickOne(
      ALL_ROLES.filter((role) => role !== roleA && role !== roleB),
      random,
    );

    const tierBaseSkill = tier === '명문 아마추어' ? 56 : tier === '지역 강호' ? 50 : 44;
    const skillBonus = Math.floor(Math.max(0, avgStat - 45) * 0.25 + fame * 0.15);

    const makeMember = (role: Role, starter: boolean): TeamMember => {
      const nickPool = MEMBER_NICKNAMES.filter((nick) => !usedNicknames.has(nick));
      const nickname = pickOne(nickPool.length ? nickPool : MEMBER_NICKNAMES, random);
      usedNicknames.add(nickname);
      const experiment = pickExperiment(role, usedExperiments, random);
      const jitter = Math.floor(random() * 10);
      const skill = clamp(tierBaseSkill + skillBonus + jitter - (starter ? 0 : 4), 40, 88);
      return {
        nickname,
        experiment,
        role,
        skill,
        form: clamp(52 + Math.floor(random() * 14), 45, 80),
        fatigue: 8,
        starter,
      };
    };

    const starters = [makeMember(roleA, true), makeMember(roleB, true)];
    const bench = makeMember(benchRole, false);
    const members = [...starters, bench];

    const baseChance = tier === '명문 아마추어' ? 40 : tier === '지역 강호' ? 52 : 66;
    const statBonus = Math.round((avgStat - 45) * 0.9);
    const fameBonus = Math.round(fame * 1.1);
    const rankBonus = qualRp >= 8400 ? 12 : qualRp >= 7600 ? 6 : 0;
    const scoutVariance = Math.round((random() - 0.4) * 14);
    const acceptChance = clamp(baseChance + statBonus + fameBonus + rankBonus + scoutVariance, 35, 98);

    const factors = [
      `평균 능력치 ${avgStat} (${statBonus >= 0 ? '+' : ''}${statBonus}%)`,
      `인지도 ${fame} (+${fameBonus}%)`,
      ...(rankBonus > 0 ? [`${qualRp >= 8400 ? '데미갓+' : '미스릴+'} (+${rankBonus}%)`] : []),
    ];

    const baseSalary = tier === '명문 아마추어' ? 760 : tier === '지역 강호' ? 640 : 540;
    const salary = baseSalary + Math.floor(fame / 5) * 20 + Math.floor(random() * 5) * 20;
    const signingBonus =
      tier === '명문 아마추어'
        ? 350 + Math.floor(random() * 5) * 50
        : tier === '지역 강호'
          ? 200 + Math.floor(random() * 4) * 50
          : 100 + Math.floor(random() * 3) * 50;
    const seasons = tier === '오픈 트라이아웃' ? 2 : random() < 0.5 ? 2 : 3;

    const styles = [styleHint, '교전 돌파형', '운영 중심형', '밸런스형'];
    const style = index === 0 ? styleHint : pickOne(styles, random);

    return {
      id: `${teamName}-${index}`,
      teamName,
      tier,
      style,
      salary,
      signingBonus,
      seasons,
      acceptChance,
      factors,
      synergyPreview: buildSynergyPreview(game, starters),
      members,
    };
  });
}

export function tryJoinTeamCandidate(
  game: Game,
  candidate: TeamCandidate,
  random: RandomSource = Math.random,
): RecruitmentAttemptResult {
  if (game.teamName) {
    return {
      game: { ...game, notices: ['이미 소속 팀이 있습니다. 이적 시장 제안을 확인하세요.'] },
      accepted: false,
      roll: 100,
    };
  }
  if (!hasUnlockedCompetitions(game)) {
    return {
      game: {
        ...game,
        notices: ['미스릴(7,600 RP) 이상 또는 인지도 5 이상을 달성한 뒤 팀 트라이아웃에 지원할 수 있습니다.'],
      },
      accepted: false,
      roll: 100,
    };
  }

  const roll = Math.floor(random() * 100);
  const next = structuredClone(game);

  if (roll < candidate.acceptChance) {
    const starters = candidate.members.filter((member) => member.starter);
    next.teamName = candidate.teamName;
    next.careerLeague = '아마추어';
    next.contract = {
      team: candidate.teamName,
      league: '아마추어',
      salary: candidate.salary,
      seasonsRemaining: candidate.seasons,
    };
    next.credits += candidate.signingBonus;
    next.teamMembers = candidate.members.map((member) => ({ ...member }));
    next.teammateExperiments = starters.map((member) => member.experiment);
    next.teammateRoles = starters.map((member) => member.role);
    next.teamHistory = [
      candidate.teamName,
      ...next.teamHistory.filter((team) => team !== candidate.teamName),
    ];
    next.history.unshift(
      `트라이아웃 합격 · ${candidate.teamName} (${candidate.tier}) 입단 · ${candidate.seasons}시즌 계약 · 계약금 ${candidate.signingBonus} C`,
    );
    next.notices = [`${candidate.teamName} 트라이아웃 합격! 3인 스쿼드 시너지와 공식 팀 일정이 열렸습니다.`];
    return { game: next, accepted: true, roll };
  }

  next.fame = clamp((next.fame ?? 0) + 1, 0, 100);
  next.stats.teamwork = clamp(next.stats.teamwork + 1, 0, 100);
  next.history.unshift(
    `트라이아웃 탈락 · ${candidate.teamName} (합격률 ${candidate.acceptChance}%) · 실전 경험으로 인지도 +1 · 팀워크 +1`,
  );
  next.notices = [
    `${candidate.teamName} 트라이아웃에서 아쉽게 탈락했습니다. (인지도 +1 · 팀워크 +1) 다른 팀에 도전해 보세요.`,
  ];
  return { game: next, accepted: false, roll };
}
