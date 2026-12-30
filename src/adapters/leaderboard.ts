import { careerTotals, majorTitleCount, mvpCount, type Game, type Rank } from '../engine/game';
import type { ProfileSession } from './careerStorage';

export const LEADERBOARD_STORAGE_KEY = 'iron-to-fame-leaderboard-v1';

const MAX_LEADERBOARD_ENTRIES = 20;

export type LeaderboardEntry = {
  id: string;
  playerName: string;
  accountId: string | null;
  representative: string;
  rank: Rank;
  rp: number;
  season: number;
  retired: boolean;
  wins: number;
  majorTitles: number;
  mvps: number;
  trophies: number;
  hallOfFame: boolean;
  score: number;
  updatedAt: string;
};

export interface LeaderboardAdapter {
  readonly mode: 'local' | 'remote';
  list(limit?: number): Promise<LeaderboardEntry[]>;
  submit(entry: LeaderboardEntry, session?: ProfileSession | null): Promise<LeaderboardEntry[]>;
}

export function calculateCareerScore(game: Game): number {
  return (
    Math.round(game.rp / 10) +
    majorTitleCount(game) * 350 +
    game.trophies * 120 +
    mvpCount(game) * 180 +
    (game.fame ?? 0) * 5 +
    (game.hallOfFame ? 1000 : 0) +
    careerTotals(game).wins * 60
  );
}

export function buildLeaderboardEntry(
  game: Game,
  session?: ProfileSession | null,
  now = new Date(),
): LeaderboardEntry {
  const accountId = session?.accountId ?? null;
  const retired = game.retired ?? false;

  return {
    id: `${accountId ?? 'local'}:${game.name}:${game.main}:${retired ? 'retired' : 'active'}`,
    playerName: game.name,
    accountId,
    representative: game.main,
    rank: game.rank,
    rp: game.rp,
    season: game.season,
    retired,
    wins: careerTotals(game).wins,
    majorTitles: majorTitleCount(game),
    mvps: mvpCount(game),
    trophies: game.trophies,
    hallOfFame: game.hallOfFame ?? false,
    score: calculateCareerScore(game),
    updatedAt: now.toISOString(),
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

function isLeaderboardEntry(value: unknown): value is LeaderboardEntry {
  if (!isRecord(value)) return false;
  return (
    typeof value.id === 'string' &&
    typeof value.playerName === 'string' &&
    (value.accountId === null || typeof value.accountId === 'string') &&
    typeof value.representative === 'string' &&
    typeof value.rank === 'string' &&
    isFiniteNumber(value.rp) &&
    isFiniteNumber(value.season) &&
    typeof value.retired === 'boolean' &&
    isFiniteNumber(value.wins) &&
    isFiniteNumber(value.majorTitles) &&
    isFiniteNumber(value.mvps) &&
    isFiniteNumber(value.trophies) &&
    typeof value.hallOfFame === 'boolean' &&
    isFiniteNumber(value.score) &&
    typeof value.updatedAt === 'string'
  );
}

function compareLeaderboardEntries(a: LeaderboardEntry, b: LeaderboardEntry): number {
  const scoreDiff = b.score - a.score;
  return scoreDiff !== 0 ? scoreDiff : b.rp - a.rp;
}

export function loadLocalLeaderboardSync(storageKey = LEADERBOARD_STORAGE_KEY): LeaderboardEntry[] {
  try {
    if (typeof localStorage === 'undefined') return [];
    const raw = localStorage.getItem(storageKey);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isLeaderboardEntry).sort(compareLeaderboardEntries);
  } catch {
    return [];
  }
}

function saveLocalLeaderboardSync(entries: LeaderboardEntry[], storageKey: string): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(storageKey, JSON.stringify(entries));
  } catch {
    // Storage can be unavailable or blocked; keep in-memory result usable.
  }
}

function isNewerEntry(candidate: LeaderboardEntry, existing: LeaderboardEntry): boolean {
  const candidateTime = Date.parse(candidate.updatedAt);
  const existingTime = Date.parse(existing.updatedAt);
  if (Number.isNaN(candidateTime) || Number.isNaN(existingTime)) {
    return candidate.updatedAt >= existing.updatedAt;
  }
  return candidateTime >= existingTime;
}

export function createLocalLeaderboardAdapter(storageKey = LEADERBOARD_STORAGE_KEY): LeaderboardAdapter {
  return {
    mode: 'local',
    async list(limit = MAX_LEADERBOARD_ENTRIES): Promise<LeaderboardEntry[]> {
      const entries = loadLocalLeaderboardSync(storageKey);
      return entries.slice(0, Math.max(0, Math.floor(limit)));
    },
    async submit(entry: LeaderboardEntry): Promise<LeaderboardEntry[]> {
      const entries = loadLocalLeaderboardSync(storageKey);
      const existingIndex = entries.findIndex((item) => item.id === entry.id);

      let nextEntries: LeaderboardEntry[];
      if (existingIndex === -1) {
        nextEntries = [...entries, entry];
      } else {
        const existing = entries[existingIndex];
        const shouldReplace =
          !existing ||
          entry.score > existing.score ||
          (entry.score === existing.score && isNewerEntry(entry, existing));
        nextEntries = entries.map((item, index) => (index === existingIndex && shouldReplace ? entry : item));
      }

      nextEntries.sort(compareLeaderboardEntries);
      nextEntries = nextEntries.slice(0, MAX_LEADERBOARD_ENTRIES);
      saveLocalLeaderboardSync(nextEntries, storageKey);
      return nextEntries;
    },
  };
}
