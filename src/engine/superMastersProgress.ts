import { COMPETITION_RP } from './competitionRules';
import { seasonQualificationRp } from './careerRules';
import type { Game, SuperMastersSeason, SuperMastersStage } from './game';
import type { RandomSource } from './random';
import { simulateTournament, TOURNAMENT_DIFFICULTY, type TournamentResult } from './tournament';

const clamp = (value: number) => Math.max(0, Math.min(100, Math.round(value)));

export type SuperMastersStepResult = {
  game: Game;
  tournamentResult: TournamentResult | null;
};

/** 4-person daily roster: player + up to 3 teammates sorted by starter status, form, and skill. */
export function buildDailyRoster(game: Game): string[] {
  const teammates = [...(game.teamMembers ?? [])]
    .sort((a, b) => Number(b.starter) - Number(a.starter) || b.form - a.form || b.skill - a.skill)
    .slice(0, 3)
    .map((member) => member.nickname);
  return [game.name, ...teammates];
}

export function currentSuperMastersSeason(game: Game): SuperMastersSeason {
  if (game.superMasters && game.superMasters.season === game.season) {
    return game.superMasters;
  }
  return {
    season: game.season,
    phase: 0,
    points: 0,
    kelDirectSeed: game.careerLeague === 'KEL',
    stageReached: null,
    dailyRoster: buildDailyRoster(game),
    champion: null,
    playerFinalPlace: null,
  };
}

export function canEnterSuperMastersPhase(game: Game): boolean {
  if (!game.teamName) return false;
  if (game.careerLeague !== 'KEL' && seasonQualificationRp(game) < COMPETITION_RP.masters) return false;
  const sm = currentSuperMastersSeason(game);
  return sm.phase < 2 && !sm.champion;
}

export function canFinishSuperMasters(game: Game): boolean {
  if (!game.teamName) return false;
  const sm = currentSuperMastersSeason(game);
  return sm.phase >= 2 && !sm.champion;
}

const stageForPlace = (place: number, kelDirectSeed: boolean): SuperMastersStage => {
  if (place <= 2) return '파이널';
  if (place <= 4) return '녹아웃';
  if (place <= 6) return '그룹';
  return kelDirectSeed ? '서바이벌' : '예선';
};

/**
 * Runs one Super Masters phase (2 phases per season).
 * KEL teams bypass online qualifiers and start directly in Survival Stage.
 */
export function playSuperMastersPhase(
  game: Game,
  random: RandomSource = Math.random,
  difficulty: number = TOURNAMENT_DIFFICULTY,
): SuperMastersStepResult {
  if (!canEnterSuperMastersPhase(game)) {
    return {
      game: {
        ...game,
        notices: ['슈퍼 마스터즈는 소속 팀과 시즌 대회 기준 데미갓(또는 KEL 소속)이 필요합니다.'],
      },
      tournamentResult: null,
    };
  }

  const next = structuredClone(game);
  const sm = currentSuperMastersSeason(next);
  const tournamentResult = simulateTournament(next, 'superMasters', random, difficulty);
  const phase = sm.phase + 1;
  const kelDirectSeed = next.careerLeague === 'KEL';
  const stageReached = stageForPlace(tournamentResult.playerPlace, kelDirectSeed);
  const awareness = tournamentResult.playerPlace === 1 ? 8 : tournamentResult.playerPlace <= 3 ? 6 : 3;

  next.fame = clamp((next.fame ?? 0) + awareness);
  next.credits += 180 + tournamentResult.circuitPoints;
  next.superMasters = {
    season: next.season,
    phase,
    points: sm.points + tournamentResult.circuitPoints,
    kelDirectSeed,
    stageReached,
    dailyRoster: buildDailyRoster(next),
    champion: null,
    playerFinalPlace: null,
  };
  next.competitionHistory = [
    {
      season: next.season,
      kind: '슈퍼 마스터즈',
      stage: phase,
      place: tournamentResult.playerPlace,
      points: tournamentResult.circuitPoints,
    },
    ...(next.competitionHistory ?? []),
  ];
  const entryLabel = kelDirectSeed ? '서바이벌 직행' : '온라인 예선 출발';
  next.history.unshift(
    `슈퍼 마스터즈 페이즈 ${phase} (${entryLabel}) · ${stageReached} ${tournamentResult.playerPlace}위 (+${tournamentResult.circuitPoints} CP)`,
  );
  next.notices = [`슈퍼 마스터즈 페이즈 ${phase} 완료 (${stageReached} · ${tournamentResult.playerPlace}위)`];

  return { game: next, tournamentResult };
}

/**
 * Resolves the 16-team Super Masters Season Final (Top 14 + 2 LCQ) with Winner's/Leader's Ban rules.
 */
export function finishSuperMasters(
  game: Game,
  random: RandomSource = Math.random,
  difficulty: number = TOURNAMENT_DIFFICULTY,
): SuperMastersStepResult {
  if (!canFinishSuperMasters(game)) {
    return {
      game: { ...game, notices: ['슈퍼 마스터즈 2개 페이즈를 먼저 완료해야 합니다.'] },
      tournamentResult: null,
    };
  }

  const next = structuredClone(game);
  const sm = currentSuperMastersSeason(next);
  const tournamentResult = simulateTournament(next, 'superMasters', random, difficulty);
  const finalPlace = tournamentResult.playerPlace;
  const champion = tournamentResult.champion;

  if (finalPlace === 1) {
    next.trophies++;
    next.awards = [`S${next.season} 슈퍼 마스터즈 파이널 MVP`, ...next.awards];
  } else if (finalPlace <= 3) {
    next.awards = [`S${next.season} 슈퍼 마스터즈 시즌 베스트`, ...next.awards];
  }

  const awareness = finalPlace === 1 ? 15 : finalPlace <= 3 ? 10 : 5;
  next.fame = clamp((next.fame ?? 0) + awareness);
  next.credits += finalPlace === 1 ? 600 : finalPlace <= 3 ? 350 : 200;
  next.superMasters = {
    ...sm,
    stageReached: '파이널',
    dailyRoster: buildDailyRoster(next),
    champion,
    playerFinalPlace: finalPlace,
  };
  next.competitionHistory = [
    {
      season: next.season,
      kind: '슈퍼 마스터즈',
      stage: 3,
      place: finalPlace,
      points: 0,
    },
    ...(next.competitionHistory ?? []),
  ];
  next.history.unshift(`슈퍼 마스터즈 파이널 결선 · ${finalPlace}위 (우승 ${champion})`);
  next.notices = [`슈퍼 마스터즈 파이널 완료 · ${finalPlace}위 (우승 ${champion})`];

  return { game: next, tournamentResult };
}
