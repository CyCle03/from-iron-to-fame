import { useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  rankEntryFee,
  rankLabel,
  nextRankStep,
  type Action,
  canReceiveHallHonor,
  hasExperimentTag,
  hyperCarryTankers,
  seasonInfo,
  retireCareer,
} from './engine/game';
import { nextCareerGoal } from './engine/careerRules';
import { collectActionNeeded, leagueBenchmarkStat, statGrade } from './engine/playerInsights';
import { advanceCareerSeason, type SeasonAdvanceResult } from './application/advanceCareerSeason';
import { CareerArchivePanel, ExperimentPoolPanel, RetiredCareer } from './components/CareerPanels';
import { HallOfFamePanel } from './components/HallOfFamePanel';
import { CreateCareer } from './components/CreateCareer';
import { AppNavigation } from './components/AppNavigation';
import { EquipmentShop, GameGuide } from './components/SecondaryViews';
import { RankRecords } from './components/RankRecords';
import { RankSnapshot } from './components/RankSnapshot';
import { SeasonCenter } from './components/SeasonCenter';
import { TournamentView } from './components/TournamentView';
import { SeasonPlanner, SeasonReport } from './components/SeasonPlanner';
import { SeasonRecapSummary } from './components/SeasonRecapSummary';
import { SeasonTurningPoint } from './components/SeasonTurningPoint';
import { TeamHub } from './components/TeamHub';
import { ToastProvider, useToast } from './components/ToastProvider';
import { STAT_LABELS, type AppView } from './constants/ui';
import { useCareerGame } from './hooks/useCareerGame';
import { careerAchievements, type CareerAchievement } from './application/careerAchievements';
import { AchievementSequence } from './components/AchievementSequence';
import { SquadSynergyHud } from './components/SquadSynergyHud';
import { LeaderboardPanel } from './components/LeaderboardPanel';
import { getExperimentAsset } from './adapters/assetRegistry';
import './style.css';
function App() {
  const { game, setGame, resetGame, storageStatus } = useCareerGame();
  const { notify } = useToast();
  const [seasonStep, setSeasonStep] = useState(0);
  const [plannedAction, setPlannedAction] = useState<Action | null>(null);
  const [report, setReport] = useState<string | null>(null);
  const [tab, setTab] = useState<AppView>('대시보드');
  const [result, setResult] = useState<SeasonAdvanceResult['tournamentResult']>(null);
  const [showSeasonRecap, setShowSeasonRecap] = useState(false);
  const [achievements, setAchievements] = useState<CareerAchievement[]>([]);
  const applyGameChange = (next: NonNullable<typeof game>) => {
    if (game) setAchievements(careerAchievements(game, next));
    setGame(next);
    if (next.notices[0]) notify(next.notices[0]);
  };
  const handleReset = () => {
    resetGame();
    setTab('대시보드');
    setSeasonStep(0);
    setPlannedAction(null);
    setReport(null);
    setResult(null);
    setShowSeasonRecap(false);
    setAchievements([]);
  };
  if (game?.retired)
    return (
      <>
        <RetiredCareer game={game} onChange={applyGameChange} onImport={setGame} onReset={handleReset} />
        {achievements.length > 0 && (
          <AchievementSequence events={achievements} onClose={() => setAchievements([])} />
        )}
      </>
    );
  if (!game) return <CreateCareer onCreate={setGame} />;
  const playWeek = (action: Action) => {
    const advanced = advanceCareerSeason(game, action);
    setAchievements(careerAchievements(game, advanced.game));
    setResult(advanced.tournamentResult);
    setReport(advanced.report);
    notify(advanced.report);
    setGame(advanced.game);
    setShowSeasonRecap(true);
    setSeasonStep(0);
    setPlannedAction(advanced.game.lastSeasonPlan);
    setTab('대시보드');
  };
  const benchmark = leagueBenchmarkStat(game.careerLeague);
  const stat = (label: string, value: number) => {
    const grade = statGrade(value);
    const diff = value - benchmark;
    return (
      <div className="stat">
        <span>
          {label} <em className={`stat-grade grade-${grade}`}>{grade}</em>
        </span>
        <b>
          {value}{' '}
          <small className={diff >= 0 ? 'stat-delta up' : 'stat-delta down'}>
            {diff >= 0 ? `+${diff}` : diff}
          </small>
        </b>
        <i>
          <i style={{ width: `${value}%` }} />
        </i>
      </div>
    );
  };
  const rankStep = nextRankStep(game.rp);
  const nextGoal = nextCareerGoal(game);
  const actionsNeeded = collectActionNeeded(game);
  const hallHonorReady = canReceiveHallHonor(game, '스타즈') || canReceiveHallHonor(game, '히어로즈');
  return (
    <main className="app">
      <header>
        <div>
          <p className="eyebrow">
            {seasonInfo(game.season).year} · 시즌 {seasonInfo(game.season).number} · S{game.season}
          </p>
          <h1>
            {game.name} <em>{rankLabel(game.rp)}</em>
          </h1>
        </div>
        <small
          className={
            storageStatus === 'saved' || storageStatus === 'remote-synced'
              ? 'save-indicator'
              : 'save-indicator warning'
          }
        >
          {storageStatus === 'remote-synced'
            ? '✓ 계정 프로필에 동기화됨'
            : storageStatus === 'saved'
              ? '✓ 이 브라우저에 자동 저장됨'
              : '⚠ 임시 저장 모드 · JSON 백업 권장'}
        </small>
        <div className="credits">C {game.credits.toLocaleString()}</div>
        <div className="fame-hud">
          <small>인지도</small>
          <b>{game.fame ?? 0}/100</b>
          <small>{game.teamName ?? '무소속'}</small>
        </div>
        <div className="rank-hud">
          <div>
            <small>현재 티어</small>
            <b>{rankLabel(game.rp)}</b>
          </div>
          <div>
            <small>랭크 포인트</small>
            <b>{game.rp.toLocaleString()} RP</b>
          </div>
          <div>
            <small>다음 승급</small>
            <b>{rankStep ? rankStep.label + '까지 ' + (rankStep.min - game.rp) + ' RP' : '서버 순위'}</b>
          </div>
          <div>
            <small>입장료</small>
            <b>{rankEntryFee(game.rp)} RP</b>
          </div>
        </div>
      </header>
      <AppNavigation
        game={game}
        activeTab={tab}
        onNavigate={setTab}
        onImport={setGame}
        onReset={handleReset}
        onRetire={() => applyGameChange(retireCareer(game))}
      />
      <div className="notice">✦ {report ?? game.notices[0]}</div>
      {actionsNeeded.length > 0 && (
        <div className="action-queue" aria-label="응답 필요 알림">
          <span className="action-queue-label">응답 필요</span>
          {actionsNeeded.map((item) => (
            <button
              type="button"
              key={item.id}
              className={item.urgent ? 'action-chip urgent' : 'action-chip'}
              onClick={() => setTab(item.targetTab)}
            >
              {item.label} →
            </button>
          ))}
        </div>
      )}
      {tab === '대시보드' && (
        <>
          <section className="career-track">
            <div>
              <p className="eyebrow">CAREER PATH</p>
              <h2>광물에서 명전까지</h2>
            </div>
            <div className="milestones">
              <span className="done">랭크 입문</span>
              <span className={game.rp >= 1000 ? 'done' : ''}>최상위 랭커</span>
              <span className={game.careerLeague === '마스터즈' || game.careerLeague === 'KEL' ? 'done' : ''}>
                마스터즈
              </span>
              <span className={game.careerLeague === 'KEL' ? 'done' : ''}>KEL</span>
              <span className={game.hallOfFame ? 'done' : ''}>명예의 전당</span>
            </div>
          </section>
          <section className="next-goal-hero">
            <div>
              <p className="eyebrow">NEXT CAREER MOMENT</p>
              <h2>{nextGoal.title}</h2>
              <p>{nextGoal.detail}</p>
              {nextGoal.progress.length > 0 && (
                <div className="goal-progress-list">
                  {nextGoal.progress.map((item) => (
                    <div key={item.label} className="goal-progress-item">
                      <span>
                        <small>{item.label}</small>
                        <b>
                          {item.current.toLocaleString()} / {item.target.toLocaleString()}
                          {item.unit}
                        </b>
                      </span>
                      <i
                        role="progressbar"
                        aria-valuenow={item.percent}
                        aria-valuemin={0}
                        aria-valuemax={100}
                      >
                        <i style={{ width: `${item.percent}%` }} />
                      </i>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <button onClick={() => setSeasonStep(0)}>이번 시즌으로 도전하기</button>
          </section>
          {hallHonorReady && (
            <section className="hof-ready-banner panel">
              <div>
                <p className="eyebrow">HALL OF FAME READY</p>
                <b>명예의 전당 선정 심사가 가능합니다</b>
              </div>
              <button onClick={() => setTab('기록·명전')}>기록·명전에서 확인 →</button>
            </section>
          )}
          <SeasonPlanner
            game={game}
            step={seasonStep}
            selected={plannedAction ?? game.lastSeasonPlan}
            onStepChange={(nextStep) => {
              if (nextStep === 0) setPlannedAction(null);
              setSeasonStep(nextStep);
            }}
            onSelect={setPlannedAction}
            onRun={playWeek}
          />
          <SeasonTurningPoint game={game} onChange={applyGameChange} />
          <SeasonReport game={game} />
          <section className="season-unit">
            <span>성장 중점 · {(game.trainingFocus ?? []).map((x) => STAT_LABELS[x]).join(' · ')}</span>
            <b>{game.seasonEvent}</b>
            <span>이번 진행 단위</span>
            <b>
              {seasonInfo(game.season).year}년 시즌 {seasonInfo(game.season).number}
            </b>
            <small>한 번의 선택으로 12주(1시즌)가 진행되며, 1년은 약 3개 시즌입니다.</small>
          </section>
          <RankSnapshot matches={game.matches} title="최근 20경기" compact />
          <SquadSynergyHud game={game} />
          <section className="er-hud">
            {(() => {
              const mainAsset = getExperimentAsset(game.main, game.role);
              return (
                <div className="portrait" style={{ borderColor: mainAsset.accentColor }}>
                  {mainAsset.imageUrl ? <img src={mainAsset.imageUrl} alt={game.main} /> : mainAsset.monogram}
                </div>
              );
            })()}
            <div className="hud-bars">
              <div>
                <span>주력 숙련도</span>
                <i className="mental">
                  <i style={{ width: `${game.mastery[game.main] ?? 0}%` }} />
                </i>
                <b>{game.mastery[game.main] ?? 0}</b>
              </div>
              <div>
                <span>멘탈</span>
                <i className="mental">
                  <i style={{ width: game.morale + '%' }} />
                </i>
                <b>{game.morale}</b>
              </div>
            </div>
            <div className="hud-meta">
              <small>주력 실험체</small>
              <b>{game.main}</b>
              <small>
                역할 · {game.role ?? '기존 커리어'}
                {hasExperimentTag(game.main, '하이퍼캐리') && (game.teammateRoles ?? []).includes('서포터')
                  ? ' · 서포터 동행 보너스'
                  : ''}
              </small>
            </div>
            <div className="match-feed">
              <small>현재 리그 · 패치 메타</small>
              <b>{game.careerLeague}</b>
              <span>{game.seasonMeta.name}</span>
            </div>
          </section>
          <details className="panel dashboard-details">
            <summary>
              <div>
                <p className="eyebrow">PLAYER DETAILS</p>
                <b>
                  {game.main} · 평균 능력치{' '}
                  {Math.round(
                    Object.values(game.stats).reduce((sum, v) => sum + v, 0) /
                      Object.values(game.stats).length,
                  )}{' '}
                  · 팀원 {(game.teammateExperiments ?? []).join(' · ') || '대기'}
                </b>
              </div>
              <span>세부 능력치·조합 펼치기</span>
            </summary>
            <div className="dashboard-details-body">
              <div>
                <h3>선수 상태 · 조합</h3>
                <div className="status">
                  <span>
                    역할 <b>{game.role ?? '기존 커리어'}</b>
                  </span>
                  <span>
                    팀원 역할 <b>{(game.teammateRoles ?? []).join(' · ')}</b>
                  </span>
                  <span>
                    팀원 실험체 <b>{(game.teammateExperiments ?? []).join(' · ') || '로스터 확정 대기'}</b>
                  </span>
                  <span>
                    대회 시그니처 <b>{game.signatureComp ?? '일반 조합'}</b>
                  </span>
                  <span>
                    검증 2인 시너지 <b>{game.duoSynergy ?? '없음'}</b>
                  </span>
                  <span>
                    조합 시너지{' '}
                    <b>
                      {game.main === '아르다' &&
                      (game.teammateRoles ?? []).includes('탱커') &&
                      (game.teammateRoles ?? []).includes('근거리 딜러')
                        ? '탱커 + 근접 딜러 · 아르다 시너지'
                        : hasExperimentTag(game.main, '하이퍼캐리') &&
                            (game.teammateRoles ?? []).includes('서포터') &&
                            !(game.teammateExperiments ?? []).includes('아르다')
                          ? (game.teammateExperiments ?? []).some((x) => hyperCarryTankers.includes(x))
                            ? '서포터 + 보호 탱커 · 강화 캐리 보너스'
                            : '서포터 동행 · 캐리 보너스'
                          : '표준 조합'}
                    </b>
                  </span>
                  {hasExperimentTag(game.main, '하이퍼캐리') && (
                    <span>
                      플레이 태그 <b className="tag-hypercarry">하이퍼캐리</b>
                    </span>
                  )}
                </div>
              </div>
              <div>
                <h3>
                  핵심 능력치{' '}
                  <small className="benchmark-note">
                    {game.careerLeague} 기준 {benchmark}
                  </small>
                </h3>
                <div className="stats">
                  {stat('피지컬', game.stats.physical)}
                  {stat('교전', game.stats.combat)}
                  {stat('운영', game.stats.macro)}
                  {stat('판단', game.stats.judgement)}
                  {stat('팀워크', game.stats.teamwork)}
                  {stat('멘탈', game.stats.mental)}
                  {stat('집중력', game.stats.focus)}
                  {stat('적응력', game.stats.adaptability)}
                </div>
              </div>
            </div>
          </details>
        </>
      )}
      {tab === '시즌·대회' && (
        <>
          <SeasonCenter game={game} />
          <TournamentView game={game} result={result} onChange={applyGameChange} />
        </>
      )}
      {tab === '팀·로스터' && (
        <>
          <TeamHub game={game} onChange={applyGameChange} />
          <ExperimentPoolPanel game={game} onChange={applyGameChange} />
        </>
      )}
      {tab === '성장·상점' && <EquipmentShop game={game} onChange={applyGameChange} />}
      {tab === '기록·명전' && (
        <>
          <RankRecords game={game} />
          <HallOfFamePanel game={game} onChange={applyGameChange} />
          <CareerArchivePanel game={game} onChange={applyGameChange} />
          <LeaderboardPanel game={game} />
        </>
      )}
      {tab === '게임 안내' && <GameGuide />}
      {achievements.length > 0 && (
        <AchievementSequence events={achievements} onClose={() => setAchievements([])} />
      )}
      <SeasonRecapSummary
        game={game}
        open={showSeasonRecap && achievements.length === 0}
        onClose={() => setShowSeasonRecap(false)}
      />
    </main>
  );
}
createRoot(document.getElementById('root')!).render(
  <ToastProvider>
    <App />
  </ToastProvider>,
);
