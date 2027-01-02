import { useEffect, useRef, useState } from 'react';
import type { Game } from '../engine/game';
import { hasUnlockedCompetitions, seasonQualificationRp } from '../engine/careerRules';
import { generateTeamCandidates, tryJoinTeamCandidate, type TeamCandidate } from '../engine/teamRecruitment';
import { playSound } from '../adapters/soundEngine';
import { shouldReduceMotion } from '../utils/motion';
import { ContractPanel, RosterPanel } from './CareerPanels';
import { RoleIcon } from './GameBadges';

type TeamHubProps = { game: Game; onChange: (game: Game) => void };

export function TeamHub({ game, onChange }: TeamHubProps) {
  const [candidates, setCandidates] = useState<TeamCandidate[]>(() => generateTeamCandidates(game));
  const [triedIds, setTriedIds] = useState<string[]>([]);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);
  const competitionsUnlocked = hasUnlockedCompetitions(game);
  const qualificationRp = seasonQualificationRp(game);
  const avgStat = Math.round(
    Object.values(game.stats).reduce((sum, value) => sum + value, 0) / Object.values(game.stats).length,
  );
  const starters = game.teamMembers.filter((member) => member.starter);
  const averageForm = starters.length
    ? Math.round(starters.reduce((sum, member) => sum + member.form, 0) / starters.length)
    : 0;

  const refreshCandidates = () => {
    playSound('click');
    setCandidates(generateTeamCandidates(game));
    setTriedIds([]);
  };

  const applyToCandidate = (candidate: TeamCandidate) => {
    if (pendingId) return;
    const commit = () => {
      const attempt = tryJoinTeamCandidate(game, candidate);
      if (!attempt.accepted) {
        setTriedIds((prev) => [...prev, candidate.id]);
      }
      onChange(attempt.game);
    };
    if (shouldReduceMotion()) {
      commit();
      return;
    }
    playSound('click');
    setPendingId(candidate.id);
    timerRef.current = window.setTimeout(() => {
      timerRef.current = null;
      setPendingId(null);
      commit();
    }, 450);
  };

  return (
    <div className="team-hub">
      <section className="team-summary panel">
        <div>
          <p className="eyebrow">TEAM HUB</p>
          <h2>{game.teamName ?? '무소속 선수'}</h2>
          <p>
            {game.careerLeague} ·{' '}
            {game.contract ? `계약 ${game.contract.seasonsRemaining}시즌 남음` : '계약 없음'}
          </p>
        </div>
        <div className="team-summary-stats">
          <span>
            <small>시즌 급여</small>
            <b>{game.contract ? `${game.contract.salary} C` : '-'}</b>
          </span>
          <span>
            <small>주전 평균 폼</small>
            <b>{game.teamName && starters.length ? averageForm : '-'}</b>
          </span>
          <span>
            <small>팀워크</small>
            <b>{game.stats.teamwork}</b>
          </span>
          <span>
            <small>스카우트 제안</small>
            <b>{game.scoutOffers.length}개</b>
          </span>
        </div>
      </section>
      {!game.teamName && !competitionsUnlocked && (
        <section className="team-empty panel">
          <p className="eyebrow">TEAM RECRUITMENT LOCKED</p>
          <h3>팀 구하기는 대회 해금 후 열립니다</h3>
          <p>
            미스릴(7,600 RP) 이상 또는 인지도 5 이상을 달성하면 능력치·명성 기반 트라이아웃으로 팀을 구할 수
            있습니다. (현재 {qualificationRp.toLocaleString()} RP · 인지도 {game.fame})
          </p>
        </section>
      )}
      {!game.teamName && competitionsUnlocked && (
        <section className="panel team-recruit-panel" aria-labelledby="team-recruit-title">
          <div className="recruit-head">
            <div>
              <p className="eyebrow">TEAM TRYOUT & RECRUITMENT</p>
              <h2 id="team-recruit-title">팀 구하기 · 트라이아웃 지원</h2>
              <small>
                평균 능력치 {avgStat} · 인지도 {game.fame} · 기준 {qualificationRp.toLocaleString()} RP에 따라
                등장 팀 등급과 합격률이 달라집니다.
              </small>
            </div>
            <button type="button" onClick={refreshCandidates}>
              🎲 새 팀 후보 탐색
            </button>
          </div>
          <div className="recruit-grid">
            {candidates.map((candidate) => {
              const tried = triedIds.includes(candidate.id);
              const evaluating = pendingId === candidate.id;
              const candidateStarters = candidate.members.filter((member) => member.starter);
              return (
                <article
                  key={candidate.id}
                  className={evaluating ? 'recruit-card is-evaluating' : 'recruit-card'}
                >
                  <div className="recruit-card-top">
                    <div>
                      <span className="recruit-tier">{candidate.tier}</span>
                      <h3>{candidate.teamName}</h3>
                      <small>{candidate.style}</small>
                    </div>
                    <div className="recruit-chance">
                      <small>예상 합격률</small>
                      <b>{candidate.acceptChance}%</b>
                    </div>
                  </div>
                  <div className="recruit-members">
                    {candidateStarters.map((member) => (
                      <span key={`${candidate.id}-${member.nickname}`}>
                        <b className="inline-role-label">
                          <RoleIcon role={member.role} size={14} /> {member.nickname}
                        </b>
                        <small>
                          {member.experiment} · {member.role} · 실력 {member.skill}
                        </small>
                      </span>
                    ))}
                  </div>
                  <div className="recruit-chips">
                    {candidate.synergyPreview.map((tag) => (
                      <em key={tag} className="stat-tag stat-tag-role">
                        {tag}
                      </em>
                    ))}
                  </div>
                  <p className="recruit-factors">{candidate.factors.join(' · ')}</p>
                  <small className="recruit-terms">
                    {candidate.seasons}시즌 · 급여 {candidate.salary} C · 계약금 {candidate.signingBonus} C
                  </small>
                  <button
                    type="button"
                    className="primary"
                    disabled={tried || pendingId !== null}
                    onClick={() => applyToCandidate(candidate)}
                  >
                    {evaluating ? '트라이아웃 심사 중...' : tried ? '지원 완료 (탈락)' : '트라이아웃 지원'}
                  </button>
                </article>
              );
            })}
          </div>
        </section>
      )}
      <RosterPanel game={game} onChange={onChange} />
      <ContractPanel game={game} onChange={onChange} />
    </div>
  );
}
