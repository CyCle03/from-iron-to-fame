import type { Game } from './game';

export type MastersRivalSummary = {
  playerRank: number;
  playerPoints: number;
  rivalId: string;
  rivalName: string;
  rivalRank: number;
  rivalPoints: number;
  gap: number;
  status: 'leading' | 'chasing' | 'tied';
  cutlinePoints: number;
  cutlineGap: number;
  headline: string;
};

export function evaluateMastersRival(game: Game): MastersRivalSummary | null {
  if (game.mastersPhase <= 0 || game.mastersSeason.standings.length < 2) return null;

  const sorted = [...game.mastersSeason.standings].sort(
    (a, b) => b.points - a.points || b.wins - a.wins || a.name.localeCompare(b.name, 'ko'),
  );
  const playerIdx = sorted.findIndex((team) => team.id === 'player');
  if (playerIdx < 0) return null;

  const player = sorted[playerIdx];
  const rivalIdx = playerIdx === 0 ? 1 : playerIdx - 1;
  const rival = sorted[rivalIdx];
  const cutlineTeam = sorted[Math.min(6, sorted.length - 1)];

  const gap = player.points - rival.points;
  const status: MastersRivalSummary['status'] = gap > 0 ? 'leading' : gap < 0 ? 'chasing' : 'tied';
  const cutlineGap = player.points - cutlineTeam.points;

  let headline: string;
  if (playerIdx === 0) {
    headline = `선두 질주 중 · 2위 ${rival.name}와 ${Math.abs(gap)} CP 차`;
  } else if (gap === 0) {
    headline = `${rivalIdx + 1}위 ${rival.name}와 동률 · 다음 페이즈 역전 기회`;
  } else {
    headline = `${rivalIdx + 1}위 ${rival.name} 추격 중 · ${Math.abs(gap)} CP 차`;
  }

  return {
    playerRank: playerIdx + 1,
    playerPoints: player.points,
    rivalId: rival.id,
    rivalName: rival.name,
    rivalRank: rivalIdx + 1,
    rivalPoints: rival.points,
    gap,
    status,
    cutlinePoints: cutlineTeam.points,
    cutlineGap,
    headline,
  };
}
