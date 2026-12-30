import { characters, kelPoolFlexibilityModifier, roleForExperiment, type Game } from './game';
import type { RandomSource } from './random';
export type TournamentKind = 'masters' | 'kel' | 'superMasters';
export type TournamentRound = {
  round: number;
  pick: string;
  place: number;
  checkpoint: boolean;
  eligible: boolean;
  banned: string[];
  designatedBan?: string | null;
  banRule?: '위너스 밴' | '리더스 밴' | null;
};
export type TournamentResult = {
  kind: TournamentKind;
  champion: string;
  playerPlace: number;
  circuitPoints: number;
  rounds: TournamentRound[];
  modifiers: { meta: number; mastery: number; roster: number };
  note: string;
};
const pool = characters;
export const TOURNAMENT_DIFFICULTY_BASELINE = 0;
export const TOURNAMENT_DIFFICULTY = 5;
const clamp = (n: number) => Math.max(1, Math.min(8, Math.round(n)));
const modifiers = (g: Game, pick: string, kind: TournamentKind = 'masters') => {
  const members = g.teamMembers ?? [];
  const roster =
    kind === 'superMasters'
      ? [...members]
          .sort((a, b) => Number(b.starter) - Number(a.starter) || b.form - a.form || b.skill - a.skill)
          .slice(0, 3)
      : members.filter((member) => member.starter);
  const rosterBonus = roster.length
    ? (roster.reduce((sum, member) => sum + member.skill + member.form - member.fatigue * 0.5, 0) /
        roster.length) *
      (kind === 'superMasters' ? 0.095 : 0.08)
    : 0;
  const mastery = (g.mastery[pick] ?? 0) * 0.15;
  const role = roleForExperiment(pick);
  const meta = role && g.seasonMeta?.strongRoles.includes(role) ? 5 : 0;
  return { meta, mastery, roster: rosterBonus };
};
const power = (g: Game, pick: string, kind: TournamentKind = 'masters') => {
  const bonus = modifiers(g, pick, kind);
  const kelFlexBonus = kind === 'kel' ? kelPoolFlexibilityModifier(g) : 0;
  return (
    (g.stats.physical +
      g.stats.combat +
      g.stats.macro +
      g.stats.judgement +
      g.stats.teamwork +
      g.stats.focus) /
      6 -
    g.fatigue * 0.18 +
    bonus.meta +
    bonus.mastery +
    bonus.roster +
    kelFlexBonus
  );
};
const checkpointCount = (round: number) =>
  round < 5 ? 0 : round === 5 ? 2 : round === 6 ? 3 : round === 7 ? 5 : round === 8 ? 7 : 8;
const banDuration = (picked: number) => (picked >= 5 ? 3 : picked === 4 ? 2 : picked === 3 ? 1 : 0);
/**
 * Masters: a lobby-wide 3-Pick-Ban simulation.
 * KEL: a per-team 2-PICK-CAP simulation.
 * Super Masters: 8-team 4-member daily roster with 3-Pick-Ban plus Winner's Ban / Leader's Ban.
 */
export function simulateTournament(
  g: Game,
  kind: TournamentKind,
  random: RandomSource = Math.random,
  difficulty: number = TOURNAMENT_DIFFICULTY,
): TournamentResult {
  const rounds: TournamentRound[] = [];
  const used: Record<string, number> = {};
  const bans: Record<string, number> = {};
  let nextDesignatedBan: string | null = null;
  let nextBanRule: '위너스 밴' | '리더스 밴' | null = null;
  let playerPlace = 8;
  let champion = '루미아 라이벌';
  const total = kind === 'kel' ? 9 : kind === 'superMasters' ? 6 : 4;
  const usesLobbyBans = kind === 'masters' || kind === 'superMasters';
  for (let round = 1; round <= total; round++) {
    const activeBans = usesLobbyBans ? Object.keys(bans).filter((x) => bans[x] > 0) : [];
    const usable =
      kind === 'kel' ? pool.filter((x) => (used[x] ?? 0) < 2) : pool.filter((x) => !activeBans.includes(x));
    const fallback =
      usable[round % usable.length] ??
      (usesLobbyBans ? pool.find((x) => !activeBans.includes(x))! : pool[round % pool.length]);
    const trained = (g.experimentPool ?? [g.main])
      .filter((character) => usable.includes(character))
      .sort((a, b) => (g.mastery[b] ?? 0) - (g.mastery[a] ?? 0));
    const pick = trained[0] ?? fallback;
    if (kind === 'kel') used[pick] = (used[pick] ?? 0) + 1;
    const place = clamp(9 - (power(g, pick, kind) + (random() - 0.5) * 30 - difficulty) / 13);
    const isCheckpointRound = (kind === 'kel' && round >= 5) || (kind === 'superMasters' && round >= 4);
    const eligible =
      (kind === 'kel' && round >= 5 && place <= checkpointCount(round)) ||
      (kind === 'superMasters' && round >= 4 && place <= (round === 4 ? 3 : round === 5 ? 5 : 8));
    rounds.push({
      round,
      pick,
      place,
      checkpoint: isCheckpointRound,
      eligible,
      banned: activeBans,
      ...(kind === 'superMasters' ? { designatedBan: nextDesignatedBan, banRule: nextBanRule } : {}),
    });
    if (usesLobbyBans) {
      for (const character of Object.keys(bans)) bans[character] = Math.max(0, bans[character] - 1);
      const lobbyPicks = [
        pick,
        ...Array.from(
          { length: 23 },
          (_, i) => pool[(round + i + (random() < 0.55 ? pool.indexOf(pick) : 0)) % pool.length],
        ),
      ];
      const counts = lobbyPicks.reduce<Record<string, number>>((all, character) => {
        all[character] = (all[character] ?? 0) + 1;
        return all;
      }, {});
      for (const [character, count] of Object.entries(counts)) {
        const duration = banDuration(count);
        if (duration) bans[character] = Math.max(bans[character] ?? 0, duration);
      }
      if (kind === 'superMasters') {
        const uniquePicked = [...new Set(lobbyPicks)];
        const candidate = uniquePicked[Math.floor(random() * uniquePicked.length)] ?? pick;
        bans[candidate] = Math.max(bans[candidate] ?? 0, 1);
        nextDesignatedBan = candidate;
        nextBanRule = round < 3 ? '위너스 밴' : '리더스 밴';
      }
    }
    playerPlace = Math.min(playerPlace, place);
    if ((kind === 'kel' || kind === 'superMasters') && eligible && place === 1) {
      champion = g.name;
      break;
    }
  }
  if (kind === 'masters') champion = playerPlace <= 2 ? g.name : '루미아 라이벌';
  if ((kind === 'kel' || kind === 'superMasters') && champion !== g.name) champion = '루미아 라이벌';
  const circuitPoints =
    playerPlace === 1
      ? 400
      : playerPlace === 2
        ? 345
        : playerPlace === 3
          ? 290
          : playerPlace === 4
            ? 245
            : 200;
  const lastPick = rounds.at(-1)?.pick ?? g.main;
  return {
    kind,
    champion,
    playerPlace,
    circuitPoints,
    rounds,
    modifiers: modifiers(g, lastPick, kind),
    note:
      kind === 'masters'
        ? '마스터즈: 8팀 3인 스쿼드 로비에 3픽밴을 적용합니다. 한 라운드에서 같은 실험체가 3명 선택되면 다음 1R, 4명이면 다음 2R, 5명 이상이면 다음 3R 동안 모든 팀이 사용할 수 없습니다.'
        : kind === 'superMasters'
          ? '슈퍼 마스터즈: KEL·마스터즈 통합 8팀 4인 데일리 로스터 체제 · 강화 3픽밴에 더해 1~3R 위너스 밴(직전 R 1위 지정), 4~6R 체크포인트 리더스 밴(종합 1위 지정)을 적용합니다.'
          : 'KEL 결승: 8팀 3인 스쿼드 기준 · 4R까지 체크포인트 없음, 5R부터 순차 부여합니다. KEL에만 2-PICK-CAP을 적용해 같은 실험체를 세 번째 선택할 수 없습니다.',
  };
}
