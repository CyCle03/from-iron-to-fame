import type { Game } from '../engine/game';
import { RankSnapshot } from './RankSnapshot';

export function RankRecords({ game }: { game: Game }) {
  const recentMatches = game.matches.slice(0, 12);

  return (
    <section className="panel records-page">
      <RankSnapshot matches={game.matches} title="최근 20경기 요약" />
      {!game.matches.length && <p>아직 기록된 랭크 경기가 없습니다.</p>}
      {recentMatches.length > 0 && (
        <div className="match-detail">
          <h3>최근 랭크 경기 상세</h3>
          <table className="match-table">
            <thead>
              <tr>
                <th>실험체</th>
                <th>순위</th>
                <th>킬/TK</th>
                <th>입장료</th>
                <th>순변동</th>
              </tr>
            </thead>
            <tbody>
              {recentMatches.map((match, index) => (
                <tr key={index}>
                  <td data-label="실험체">{match.name}</td>
                  <td data-label="순위">#{match.place}</td>
                  <td data-label="킬/TK">
                    {match.kills}킬 / {match.tk ?? match.kills}TK
                  </td>
                  <td data-label="입장료">{match.fee ?? 0} RP</td>
                  <td data-label="순변동" className={match.rp >= 0 ? 'up' : 'down'}>
                    {match.rp >= 0 ? `+${match.rp}` : match.rp} RP
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <h2>대회 성적</h2>
      {game.competitionHistory.length ? (
        <div className="competition-list">
          {game.competitionHistory.slice(0, 12).map((record, index) => (
            <span key={index}>
              <b>
                S{record.season} {record.kind} {record.stage}
              </b>
              <small>
                {record.place ? `${record.place}위` : '결과 기록'}
                {record.points ? ` · ${record.points} CP` : ''}
              </small>
            </span>
          ))}
        </div>
      ) : (
        <p>아직 기록된 대회가 없습니다.</p>
      )}
      <h2>커리어 로그</h2>
      <ol>
        {game.history.slice(0, 12).map((entry, index) => (
          <li key={index}>{entry}</li>
        ))}
      </ol>
    </section>
  );
}
