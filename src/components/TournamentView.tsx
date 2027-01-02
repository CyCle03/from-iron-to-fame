import { useEffect, useState } from 'react';
import { joinAmateurTeam, joinKel, promoteTeamToKel, type Game } from '../engine/game';
import {
  canJoinAmateurTeam,
  canJoinKel,
  canPromoteTeamToKel,
  competitionUnlockStatus,
  seasonQualificationRp,
  kelSelectionRequirementLabel,
  kelTeamPromotionRequirementLabel,
} from '../engine/careerRules';
import {
  buildDailyRoster,
  canEnterSuperMastersPhase,
  canFinishSuperMasters,
  currentSuperMastersSeason,
  finishSuperMasters,
  playSuperMastersPhase,
} from '../engine/superMastersProgress';
import type { TournamentResult } from '../engine/tournament';
import { buildTournamentHighlights } from '../engine/tournamentHighlights';
import { playSound } from '../adapters/soundEngine';
import { RoleIcon } from './GameBadges';

type CompetitionLockedViewProps = {
  game: Game;
  onGoDashboard: () => void;
};

export function CompetitionLockedView({ game, onGoDashboard }: CompetitionLockedViewProps) {
  const status = competitionUnlockStatus(game);
  const rpPercent = Math.min(100, Math.round((status.qualificationRp / status.targetRp) * 100));
  const famePercent = Math.min(100, Math.round((status.fame / status.targetFame) * 100));

  return (
    <section className="competition-locked panel" aria-labelledby="competition-locked-title">
      <p className="eyebrow">RANK GROWTH PHASE · 대회 도전 잠금</p>
      <h2 id="competition-locked-title">아직 랭크 육성 단계입니다</h2>
      <p>
        처음부터 공식 대회에 참가할 수 없습니다. 랭크를 <strong>미스릴(7,600 RP) 이상</strong>으로
        끌어올리거나 <strong>인지도(명성) {status.targetFame} 이상</strong>을 달성하면 대회와 팀 도전 무대가
        열립니다.
      </p>
      <div className="goal-progress-list">
        <div className="goal-progress-item">
          <span>
            <small>랭크 자격 (미스릴 달성)</small>
            <b>
              {status.qualificationRp.toLocaleString()} / {status.targetRp.toLocaleString()} RP
            </b>
          </span>
          <i role="progressbar" aria-valuenow={rpPercent} aria-valuemin={0} aria-valuemax={100}>
            <i style={{ width: `${rpPercent}%` }} />
          </i>
        </div>
        <div className="goal-progress-item">
          <span>
            <small>명성 자격 (인지도)</small>
            <b>
              {status.fame} / {status.targetFame}
            </b>
          </span>
          <i role="progressbar" aria-valuenow={famePercent} aria-valuemin={0} aria-valuemax={100}>
            <i style={{ width: `${famePercent}%` }} />
          </i>
        </div>
      </div>
      <ol className="competition-roadmap">
        <li>
          <strong>1단계 · 전국 아마추어 대회 (KeG)</strong>
          <small>미스릴(7,600 RP) 이상 달성 시 시즌 진행과 함께 자동 참가</small>
        </li>
        <li>
          <strong>2단계 · 아마추어 팀 결성</strong>
          <small>미스릴(7,600 RP) 이상 · 인지도 5 이상 달성 시 팀 합류 및 스카우트 개방</small>
        </li>
        <li>
          <strong>3단계 · 마스터즈 · 슈퍼 마스터즈</strong>
          <small>데미갓(8,400 RP) 이상 · 인지도 15 이상 · 팀 소속 시 공식 서킷 도전</small>
        </li>
        <li>
          <strong>4단계 · KEL 프로 리그</strong>
          <small>마스터즈 서킷 포인트·최근 시즌 결승 TOP3·인지도 달성 시 프로 합류</small>
        </li>
      </ol>
      <div className="wizard-actions">
        <button type="button" className="primary" onClick={onGoDashboard}>
          대시보드에서 랭크 시즌 진행하기
        </button>
      </div>
    </section>
  );
}

type TournamentViewProps = {
  game: Game;
  result: TournamentResult | null;
  onChange: (game: Game) => void;
};

export function TournamentView({ game, result, onChange }: TournamentViewProps) {
  const [superResult, setSuperResult] = useState<TournamentResult | null>(null);
  const [selectedRound, setSelectedRound] = useState<number | null>(null);
  const [isReplaying, setIsReplaying] = useState(false);
  const qualificationRp = seasonQualificationRp(game);
  const unlock = competitionUnlockStatus(game);
  const superMasters = currentSuperMastersSeason(game);
  const dailyRoster = buildDailyRoster(game);
  const activeResult = superResult ?? result;
  const focusedRound =
    activeResult?.rounds.find((round) => round.round === selectedRound) ??
    activeResult?.rounds.at(-1) ??
    null;

  useEffect(() => {
    if (!isReplaying || !activeResult || activeResult.rounds.length === 0) return;
    const rounds = activeResult.rounds;
    const currentIdx = Math.max(
      0,
      rounds.findIndex((round) => round.round === selectedRound),
    );
    const timer = window.setTimeout(() => {
      const nextIdx = currentIdx + 1;
      if (nextIdx >= rounds.length) {
        setIsReplaying(false);
        return;
      }
      const nextRound = rounds[nextIdx];
      setSelectedRound(nextRound.round);
      playSound(nextRound.place === 1 ? 'trophy' : 'click');
    }, 850);
    return () => window.clearTimeout(timer);
  }, [isReplaying, selectedRound, activeResult]);

  const toggleReplay = () => {
    if (!activeResult || activeResult.rounds.length === 0) return;
    if (isReplaying) {
      setIsReplaying(false);
      return;
    }
    const first = activeResult.rounds[0];
    setSelectedRound(first.round);
    setIsReplaying(true);
    playSound(first.place === 1 ? 'trophy' : 'click');
  };
  const competitionName = (kind: Game['competitionHistory'][number]['kind'], stage: number) => {
    if (kind === '마스터즈') return `마스터즈 ${stage}단계`;
    if (kind === '슈퍼 마스터즈')
      return stage === 3 ? '슈퍼 마스터즈 파이널' : `슈퍼 마스터즈 페이즈 ${stage}`;
    if (kind !== '지역 컵') return kind;
    return stage === 1 ? '대통령배 KeG 지역대표선발전' : '대통령배 KeG 전국결선';
  };
  const competitionPlaceLabel = (record: Game['competitionHistory'][number]) => {
    if (record.place > 0) return `${record.place}위`;
    if (
      record.kind === 'LCQ' &&
      game.competitionHistory.some(
        (other) => other.season === record.season && other.kind === '시즌 파이널' && other.place > 0,
      )
    ) {
      return '직행 면제';
    }
    return '진출 실패';
  };

  return (
    <section className="tournament panel">
      <h2>커리어 경쟁 무대</h2>
      <div className="career-progress">
        <b>인지도 {game.fame}/100</b>
        <b>시즌 대회 기준 {qualificationRp} RP</b>
        <span>
          {game.teamName ?? '무소속'} · {game.careerLeague}
          {game.careerLeague === 'KEL' ? ' · 4인 로스터' : ''}
        </span>
        <small>미스릴 전국대회 → 팀 결성 → 데미갓 마스터즈 → KEL</small>
      </div>
      {game.teamName ? (
        <div className="roster-card">
          <b>{game.teamName}</b>
          <div className="member-grid">
            <span>
              <b className="inline-role-label">
                <RoleIcon role={game.role} size={15} /> {game.name}
              </b>
              <small>
                {game.main} · {game.role} · 주전
              </small>
            </span>
            {game.teamMembers.map((member, index) => (
              <span key={`${member.experiment}-${index}`}>
                <b className="inline-role-label">
                  <RoleIcon role={member.role} size={15} /> {member.nickname}
                </b>
                <small>
                  {member.experiment} · {member.role} · 실력 {member.skill} · 폼 {member.form}
                  {member.starter ? ' · 주전' : ' · 후보'}
                </small>
              </span>
            ))}
          </div>
          <small>
            {game.careerLeague === 'KEL' ? 'KEL 4인 로스터' : '현재 3인 스쿼드'} · 우승 {game.trophies}회
          </small>
        </div>
      ) : (
        <div className="roster-card">
          <b>소속 팀 없음</b>
          <small>
            팀·로스터 탭에서 능력치·명성 기반 트라이아웃으로 팀을 구하면 3인 스쿼드와 팀 대회가 열립니다.
          </small>
        </div>
      )}
      <div className="tournament-buttons">
        <button disabled={!canJoinAmateurTeam(game)} onClick={() => onChange(joinAmateurTeam(game))}>
          <b>아마추어 팀 합류</b>
          <small>미스릴 이상 · 인지도 5 · 팀 결성</small>
        </button>
        <button disabled={!canPromoteTeamToKel(game)} onClick={() => onChange(promoteTeamToKel(game))}>
          <b>팀 전체 KEL 승격</b>
          <small>아마추어 팀 · {kelTeamPromotionRequirementLabel()}</small>
        </button>
        <button disabled={!canJoinKel(game)} onClick={() => onChange(joinKel(game))}>
          <b>KEL 4인 로스터 합류</b>
          <small>{kelSelectionRequirementLabel()}</small>
        </button>
      </div>
      <h2>슈퍼 마스터즈 (2026 통합 최강전)</h2>
      {unlock.superMastersUnlocked ? (
        <>
          <div className="career-progress">
            <b>
              Phase {superMasters.phase}/2 · {superMasters.points} CP
            </b>
            <span>
              {game.careerLeague === 'KEL' ? 'KEL 서바이벌 직행 시드' : '온라인 예선 출발'} ·{' '}
              {superMasters.stageReached ? `최근 단계 ${superMasters.stageReached}` : '미참가'}
            </span>
            <small>데일리 4인 로스터: {dailyRoster.join(' · ')}</small>
          </div>
          <div className="tournament-buttons">
            <button
              disabled={!canEnterSuperMastersPhase(game)}
              onClick={() => {
                const step = playSuperMastersPhase(game);
                if (step.tournamentResult) setSuperResult(step.tournamentResult);
                onChange(step.game);
              }}
            >
              <b>슈퍼 마스터즈 페이즈 진행</b>
              <small>KEL·마스터즈 통합 · 위너스/리더스 밴</small>
            </button>
            <button
              disabled={!canFinishSuperMasters(game)}
              onClick={() => {
                const step = finishSuperMasters(game);
                if (step.tournamentResult) setSuperResult(step.tournamentResult);
                onChange(step.game);
              }}
            >
              <b>슈퍼 마스터즈 파이널 결선</b>
              <small>16팀 체크포인트 파이널 (2페이즈 완료 후)</small>
            </button>
          </div>
        </>
      ) : (
        <div className="career-progress">
          <b>데미갓(8,400 RP) 이상 · 소속 팀 달성 시 해금</b>
          <small>
            마스터즈 진출 자격을 갖추거나 KEL에 합류하면 슈퍼 마스터즈 2026 통합 최강전에 도전할 수 있습니다.
          </small>
        </div>
      )}
      <h2>자동 참가 결과</h2>
      <p>자격을 충족한 대회는 시즌 진행과 함께 자동 처리됩니다. 아래에는 최근 결과만 표시합니다.</p>
      <div className="competition-results">
        {game.competitionHistory.slice(0, 8).map((record, index) => (
          <article key={record.season + '-' + record.kind + '-' + record.stage + '-' + index}>
            <span>
              <small>S{record.season}</small>
              {competitionName(record.kind, record.stage)}
            </span>
            <b>{competitionPlaceLabel(record)}</b>
            {record.points > 0 && <small>{record.points} CP</small>}
          </article>
        ))}
        {!game.competitionHistory.length && (
          <small>미스릴 달성 후 전국 아마추어 대회부터 자동 참가합니다.</small>
        )}
      </div>
      {activeResult && (
        <article className="result broadcast-result">
          <div className="broadcast-head">
            <div>
              <p className="eyebrow">
                {activeResult.kind === 'masters'
                  ? 'MASTERS PHASE · BROADCAST RECAP'
                  : activeResult.kind === 'superMasters'
                    ? 'SUPER MASTERS · BROADCAST RECAP'
                    : 'KEL FINAL · BROADCAST RECAP'}
              </p>
              <h2>우승: {activeResult.champion}</h2>
            </div>
            <div className="broadcast-kpis">
              <span>
                <small>내 최고 순위</small>
                <b className={activeResult.playerPlace === 1 ? 'up' : ''}>{activeResult.playerPlace}위</b>
              </span>
              <span>
                <small>서킷 포인트</small>
                <b>+{activeResult.circuitPoints} CP</b>
              </span>
              <span>
                <small>총 라운드</small>
                <b>{activeResult.rounds.length}R</b>
              </span>
            </div>
          </div>
          <p>{activeResult.note}</p>
          <div className="modifier-chips" aria-label="마지막 라운드 전력 보정">
            <span>
              메타{' '}
              {activeResult.modifiers.meta >= 0
                ? `+${activeResult.modifiers.meta.toFixed(1)}`
                : activeResult.modifiers.meta.toFixed(1)}
            </span>
            <span>숙련도 +{activeResult.modifiers.mastery.toFixed(1)}</span>
            <span>로스터 +{activeResult.modifiers.roster.toFixed(1)}</span>
          </div>
          <small>전력에 더해진 보정값입니다. 최종 순위는 경기 난수와 상대 전력에도 영향을 받습니다.</small>
          {activeResult.rounds.length > 0 && (
            <div className="round-replay-bar" aria-label="라운드별 리플레이 탐색">
              <div className="replay-controls">
                <small className="eyebrow">ROUND REPLAY</small>
                <button type="button" className="subtle-btn" onClick={toggleReplay}>
                  {isReplaying ? '⏸ 리플레이 일시정지' : '▶ 라이브 리플레이 재생'}
                </button>
              </div>
              <div className="round-chip-strip">
                {activeResult.rounds.map((round) => {
                  const isSelected = focusedRound?.round === round.round;
                  return (
                    <button
                      key={round.round}
                      type="button"
                      className={`round-chip${isSelected ? ' active' : ''}${round.place === 1 ? ' win' : round.place <= 3 ? ' top3' : ''}`}
                      onClick={() => {
                        setIsReplaying(false);
                        playSound('click');
                        setSelectedRound(round.round);
                      }}
                    >
                      <span>{round.round}R</span>
                      <b>#{round.place}</b>
                    </button>
                  );
                })}
              </div>
              {focusedRound && (
                <div className="round-spotlight">
                  <div>
                    <small>ROUND {focusedRound.round} SPOTLIGHT</small>
                    <b>
                      {focusedRound.pick} · {focusedRound.place}위
                      {focusedRound.checkpoint && (
                        <em className={focusedRound.eligible ? 'cp-on' : 'cp-off'}>
                          {focusedRound.eligible ? '체크포인트 보유' : '체크포인트 미보유'}
                        </em>
                      )}
                    </b>
                  </div>
                  <span>
                    {focusedRound.designatedBan
                      ? `${focusedRound.banRule}: ${focusedRound.designatedBan}`
                      : focusedRound.banned.length
                        ? `로비 밴: ${focusedRound.banned.join(' · ')}`
                        : '적용된 밴 없음'}
                  </span>
                </div>
              )}
            </div>
          )}
          {(() => {
            const highlights = buildTournamentHighlights(activeResult);
            if (!highlights.length) return null;
            return (
              <ol className="highlight-timeline" aria-label="대회 승부처 하이라이트">
                {highlights.map((item) => (
                  <li key={`${item.phase}-${item.round}`} className={`highlight-step ${item.tone}`}>
                    <span className="highlight-phase">
                      {item.phase} · {item.round}R
                    </span>
                    <b>{item.title}</b>
                    <small>{item.detail}</small>
                  </li>
                ))}
              </ol>
            );
          })()}
          <table>
            <thead>
              <tr>
                <th>라운드</th>
                <th>선택 실험체</th>
                <th>순위</th>
                <th>체크포인트</th>
                <th>이번 R 밴</th>
                {activeResult.kind === 'superMasters' && <th>지정 밴</th>}
              </tr>
            </thead>
            <tbody>
              {activeResult.rounds.map((round) => (
                <tr key={round.round}>
                  <td data-label="라운드">{round.round}R</td>
                  <td data-label="선택 실험체">{round.pick}</td>
                  <td data-label="순위">{round.place}위</td>
                  <td data-label="체크포인트">
                    {round.checkpoint ? (round.eligible ? '보유' : '미보유') : '-'}
                  </td>
                  <td data-label="이번 R 밴">{round.banned.length ? round.banned.join(' · ') : '-'}</td>
                  {activeResult.kind === 'superMasters' && (
                    <td data-label="지정 밴">
                      {round.designatedBan ? `${round.banRule}: ${round.designatedBan}` : '-'}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </article>
      )}
    </section>
  );
}
