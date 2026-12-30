import { useState } from 'react';
import type { Game } from '../engine/game';
import { RankSnapshot } from './RankSnapshot';
import { CareerTrendChart } from './CareerTrendChart';

type CompetitionFilter = 'all' | 'wins' | 'masters' | 'kel' | 'keg';

export function RankRecords({ game }: { game: Game }) {
  const [compFilter, setCompFilter] = useState<CompetitionFilter>('all');
  const [showAllMatches, setShowAllMatches] = useState(false);

  const recentMatches = showAllMatches ? game.matches.slice(0, 30) : game.matches.slice(0, 12);
  const filteredCompetitions = game.competitionHistory.filter((record) => {
    if (compFilter === 'wins') return record.place === 1;
    if (compFilter === 'masters')
      return (
        record.kind === '마스터즈' ||
        record.kind === 'LCQ' ||
        record.kind === '시즌 파이널' ||
        record.kind === '슈퍼 마스터즈'
      );
    if (compFilter === 'kel') return record.kind === 'KEL';
    if (compFilter === 'keg') return record.kind === '지역 컵';
    return true;
  });

  return (
    <section className="panel records-page">
      <RankSnapshot matches={game.matches} title="최근 20경기 요약" />
      <CareerTrendChart matches={game.matches} limit={20} />
      {!game.matches.length && <p>아직 기록된 랭크 경기가 없습니다.</p>}
      {recentMatches.length > 0 && (
        <div className="match-detail">
          <div className="section-inline-head">
            <h3>최근 랭크 경기 상세</h3>
            {game.matches.length > 12 && (
              <button type="button" className="subtle-btn" onClick={() => setShowAllMatches((prev) => !prev)}>
                {showAllMatches
                  ? '최근 12경기만 보기'
                  : `최대 30경기 펼치기 (${Math.min(30, game.matches.length)})`}
              </button>
            )}
          </div>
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
      <div className="section-inline-head">
        <h2>대회 성적</h2>
        {game.competitionHistory.length > 0 && (
          <div className="filter-chips" role="group" aria-label="대회 성적 필터">
            {(
              [
                ['all', '전체'],
                ['wins', '우승만'],
                ['masters', '마스터즈'],
                ['kel', 'KEL'],
                ['keg', 'KeG'],
              ] as [CompetitionFilter, string][]
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                className={compFilter === key ? 'filter-chip active' : 'filter-chip'}
                aria-pressed={compFilter === key}
                onClick={() => setCompFilter(key)}
              >
                {label}
              </button>
            ))}
          </div>
        )}
      </div>
      {filteredCompetitions.length ? (
        <div className="competition-list">
          {filteredCompetitions.slice(0, 16).map((record, index) => (
            <span key={index} className={record.place === 1 ? 'comp-win' : ''}>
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
        <p>
          {game.competitionHistory.length
            ? '선택한 조건에 해당하는 대회 기록이 없습니다.'
            : '아직 기록된 대회가 없습니다.'}
        </p>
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
