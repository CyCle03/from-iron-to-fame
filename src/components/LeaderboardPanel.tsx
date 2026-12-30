import { useMemo, useState } from 'react';
import type { Game } from '../engine/game';
import {
  buildLeaderboardEntry,
  calculateCareerScore,
  createLocalLeaderboardAdapter,
  loadLocalLeaderboardSync,
  type LeaderboardAdapter,
  type LeaderboardEntry,
} from '../adapters/leaderboard';

import type { ProfileSession } from '../adapters/careerStorage';

type LeaderboardPanelProps = {
  game: Game;
  adapter?: LeaderboardAdapter;
  session?: ProfileSession | null;
};

export function LeaderboardPanel({ game, adapter, session }: LeaderboardPanelProps) {
  const activeAdapter = useMemo(() => adapter ?? createLocalLeaderboardAdapter(), [adapter]);
  const [entries, setEntries] = useState<LeaderboardEntry[]>(() => loadLocalLeaderboardSync());
  const [submitted, setSubmitted] = useState(false);

  const currentScore = calculateCareerScore(game);

  const submitCurrent = async () => {
    const entry = buildLeaderboardEntry(game, session);
    const next = await activeAdapter.submit(entry, session);
    setEntries(next);
    setSubmitted(true);
  };

  return (
    <section className="panel leaderboard-panel" aria-labelledby="leaderboard-title">
      <div className="leaderboard-head">
        <div>
          <p className="eyebrow">HALL OF FAME RANKING</p>
          <h2 id="leaderboard-title">커리어 랭킹 보드</h2>
        </div>
        <div className="leaderboard-score-box">
          <small>현재 커리어 평점</small>
          <b>{currentScore.toLocaleString()} PTS</b>
        </div>
      </div>

      <div className="leaderboard-actions">
        <button type="button" onClick={() => void submitCurrent()}>
          {submitted ? '로컬 랭킹 보드 갱신됨 ✓' : '현재 기록을 로컬 랭킹에 등록'}
        </button>
        <small>
          {activeAdapter.mode === 'remote'
            ? '계정 로그인 기반 통합 랭킹에 연결되어 있습니다.'
            : '현재 브라우저 로컬 랭킹 모드입니다. 향후 계정 로그인 연동 시 전체 통합 랭킹으로 확장됩니다.'}
        </small>
      </div>

      {entries.length > 0 ? (
        <table className="leaderboard-table">
          <thead>
            <tr>
              <th>순위</th>
              <th>선수</th>
              <th>대표 실험체</th>
              <th>티어 · RP</th>
              <th>메이저 트로피</th>
              <th>평점</th>
            </tr>
          </thead>
          <tbody>
            {entries.slice(0, 10).map((entry, index) => (
              <tr key={entry.id}>
                <td data-label="순위">#{index + 1}</td>
                <td data-label="선수">
                  <b>{entry.playerName}</b> {entry.hallOfFame ? '★' : ''}
                </td>
                <td data-label="대표 실험체">{entry.representative}</td>
                <td data-label="티어 · RP">
                  {entry.rank} · {entry.rp.toLocaleString()} RP
                </td>
                <td data-label="메이저 트로피">{entry.trophies}개</td>
                <td data-label="평점">
                  <b>{entry.score.toLocaleString()}</b>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <p className="official-note">
          아직 등록된 커리어가 없습니다. 위 버튼으로 현재 커리어를 로컬 랭킹 보드에 남겨 보세요.
        </p>
      )}
    </section>
  );
}
