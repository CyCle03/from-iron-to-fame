import type { TournamentResult, TournamentRound } from './tournament';

export type TournamentHighlight = {
  phase: '오프닝' | '전환점' | '체크포인트' | '파이널';
  round: number;
  title: string;
  detail: string;
  tone: 'positive' | 'neutral' | 'clutch';
};

function describeRoundPick(round: TournamentRound): string {
  const banNote = round.designatedBan
    ? ` · ${round.banRule ?? '지정 밴'} ${round.designatedBan}`
    : round.banned.length > 0
      ? ` · 밴 ${round.banned.slice(0, 2).join('·')}`
      : '';
  return `${round.pick} 선택 · ${round.place}위${banNote}`;
}

export function buildTournamentHighlights(result: TournamentResult): TournamentHighlight[] {
  const rounds = result.rounds;
  if (!rounds.length) return [];

  const highlights: TournamentHighlight[] = [];
  const first = rounds[0];
  highlights.push({
    phase: '오프닝',
    round: first.round,
    title: first.place <= 2 ? `초반 기선 제압 (${first.place}위)` : `오프닝 탐색전 (${first.place}위)`,
    detail: describeRoundPick(first),
    tone: first.place <= 2 ? 'positive' : 'neutral',
  });

  const checkpointRound = rounds.find((round) => round.checkpoint && round.eligible);
  const bestMidRound = rounds
    .slice(1, Math.max(1, rounds.length - 1))
    .sort((a, b) => a.place - b.place || a.round - b.round)[0];

  if (checkpointRound && checkpointRound.round !== first.round) {
    highlights.push({
      phase: '체크포인트',
      round: checkpointRound.round,
      title: `${checkpointRound.round}R 체크포인트 활성화`,
      detail: `${describeRoundPick(checkpointRound)} · 최종 생존 시 우승 조건 확보`,
      tone: 'clutch',
    });
  } else if (bestMidRound) {
    highlights.push({
      phase: '전환점',
      round: bestMidRound.round,
      title:
        bestMidRound.place === 1
          ? `${bestMidRound.round}R 라운드 1위 반등`
          : `${bestMidRound.round}R 중반 승부처`,
      detail: describeRoundPick(bestMidRound),
      tone: bestMidRound.place <= 3 ? 'positive' : 'neutral',
    });
  }

  const last = rounds[rounds.length - 1];
  if (last.round !== first.round) {
    const won = result.playerPlace === 1;
    highlights.push({
      phase: '파이널',
      round: last.round,
      title: won
        ? `${last.round}R 최종 생존 · 대회 우승`
        : `${last.round}R 최종 ${result.playerPlace}위 마감`,
      detail: `${describeRoundPick(last)} · 우승 ${result.champion}`,
      tone: won ? 'clutch' : last.place <= 3 ? 'positive' : 'neutral',
    });
  }

  return highlights;
}
