import { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { rankEntryFee, rankLabel, nextRankStep, type Action, seasonInfo, retireCareer } from './engine/game';
import { rankFor } from './engine/rank';
import {
  CAREER_REQUIREMENTS,
  hasUnlockedCompetitions,
  nextCareerGoal,
  seasonQualificationRp,
} from './engine/careerRules';
import { collectActionNeeded, leagueBenchmarkStat, statGrade } from './engine/playerInsights';
import { generateEsportsNews } from './engine/esportsNews';
import { advanceCareerSeason, type SeasonAdvanceResult } from './application/advanceCareerSeason';
import { playSound } from './adapters/soundEngine';
import { applyTheme, loadSavedTheme } from './adapters/themeStorage';
import { getRankAsset } from './adapters/assetRegistry';
import { CareerArchivePanel, ExperimentPoolPanel, RetiredCareer } from './components/CareerPanels';
import { HallOfFamePanel } from './components/HallOfFamePanel';
import { CreateCareer } from './components/CreateCareer';
import { AppNavigation } from './components/AppNavigation';
import { EquipmentShop, GameGuide } from './components/SecondaryViews';
import { RankRecords } from './components/RankRecords';
import { RankSnapshot } from './components/RankSnapshot';
import { SeasonCenter } from './components/SeasonCenter';
import { CompetitionLockedView, TournamentView } from './components/TournamentView';
import { SeasonPlanner, SeasonReport } from './components/SeasonPlanner';
import { SeasonRecapSummary } from './components/SeasonRecapSummary';
import { SeasonTurningPoint } from './components/SeasonTurningPoint';
import { TeamHub } from './components/TeamHub';
import { ToastProvider, useToast } from './components/ToastProvider';
import { TierEmblem } from './components/GameBadges';
import { NAVIGATION_TABS, SEASON_ACTIONS, STAT_LABELS, type AppView } from './constants/ui';
import { shouldReduceMotion } from './utils/motion';
import { useCareerGame } from './hooks/useCareerGame';
import { useElcherlabAuth } from './hooks/useElcherlabAuth';
import { careerAchievements, type CareerAchievement } from './application/careerAchievements';
import { AchievementSequence } from './components/AchievementSequence';
import { SquadSynergyHud } from './components/SquadSynergyHud';
import { ExperimentPoolOverview } from './components/ExperimentPoolOverview';
import { LeaderboardPanel } from './components/LeaderboardPanel';
import { MilestoneShelf } from './components/MilestoneShelf';
import './style.css';
function App() {
  const auth = useElcherlabAuth();
  const { game, setGame, resetGame, storageStatus } = useCareerGame({ session: auth.session });
  const { notify } = useToast();
  const authProps = {
    user: auth.user,
    loading: auth.loading,
    onLogin: async (username: string, password: string) => {
      const result = await auth.login(username, password);
      if (result.ok) notify(`@${result.user.username} 계정으로 로그인했습니다.`);
      return result;
    },
    onSignup: async (username: string, password: string, ageConfirm: boolean) => {
      const result = await auth.signup(username, password, ageConfirm);
      if (result.ok) notify(`@${result.user.username} 계정 가입 및 로그인 완료.`);
      return result;
    },
    onLogout: async () => {
      await auth.logout();
      notify('로그아웃했습니다. 게스트 로컬 모드로 전환합니다.', 'info');
    },
  };
  const [seasonStep, setSeasonStep] = useState(0);
  const [plannedAction, setPlannedAction] = useState<Action | null>(null);
  const [report, setReport] = useState<string | null>(null);
  const [tab, setTab] = useState<AppView>('대시보드');
  const [result, setResult] = useState<SeasonAdvanceResult['tournamentResult']>(null);
  const [showSeasonRecap, setShowSeasonRecap] = useState(false);
  const [achievements, setAchievements] = useState<CareerAchievement[]>([]);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [simulatingAction, setSimulatingAction] = useState<Action | null>(null);
  const simTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (simTimerRef.current !== null) window.clearTimeout(simTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!game || game.retired) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (showSeasonRecap || achievements.length > 0) return;
      const target = event.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;
      const index = Number(event.key) - 1;
      if (index >= 0 && index < NAVIGATION_TABS.length) {
        playSound('click');
        setTab(NAVIGATION_TABS[index]);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [game, showSeasonRecap, achievements.length]);

  const navigateToSection = (targetTab: AppView, sectionId?: string) => {
    playSound('click');
    setTab(targetTab);
    if (!sectionId) return;
    requestAnimationFrame(() => {
      document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  };
  const applyGameChange = (next: NonNullable<typeof game>) => {
    if (game) {
      const gained = careerAchievements(game, next);
      setAchievements(gained);
      if (gained.some((item) => item.category === '커리어 이정표')) playSound('hallOfFame');
      else if (gained.some((item) => item.title.includes('우승'))) playSound('trophy');
      else if (next.credits < game.credits) playSound('purchase');
      else if (next.teamName !== game.teamName || next.contract !== game.contract) playSound('contract');
      else playSound('click');
    }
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
  if (!game) return <CreateCareer onCreate={setGame} auth={authProps} />;
  const playWeek = (action: Action) => {
    if (simulatingAction) return;
    const commitSeason = () => {
      const advanced = advanceCareerSeason(game, action);
      const gained = careerAchievements(game, advanced.game);
      setAchievements(gained);
      if (gained.some((item) => item.title.includes('우승'))) playSound('trophy');
      else if (rankFor(advanced.game.rp) !== rankFor(game.rp) && advanced.game.rp > game.rp)
        playSound('rankUp');
      else playSound('seasonComplete');
      setResult(advanced.tournamentResult);
      setReport(advanced.report);
      notify(advanced.report);
      setGame(advanced.game);
      setShowSeasonRecap(true);
      setSeasonStep(0);
      setPlannedAction(advanced.game.lastSeasonPlan);
      setTab('대시보드');
    };
    if (shouldReduceMotion()) {
      commitSeason();
      return;
    }
    playSound('click');
    setSimulatingAction(action);
    simTimerRef.current = window.setTimeout(() => {
      simTimerRef.current = null;
      setSimulatingAction(null);
      commitSeason();
    }, 520);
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
  const currentRank = rankFor(game.rp);
  const rankAccent = getRankAsset(currentRank).accentColor;
  const nextGoal = nextCareerGoal(game);
  const competitionsUnlocked = hasUnlockedCompetitions(game);
  const actionsNeeded = collectActionNeeded(game);
  const newsItems = generateEsportsNews(game);
  return (
    <main className={tab === '대시보드' ? 'app' : 'app is-subtab'}>
      <header>
        <div>
          <p className="eyebrow">
            {seasonInfo(game.season).year} · 시즌 {seasonInfo(game.season).number} · S{game.season}
          </p>
          <h1 className="player-title-row">
            <TierEmblem rank={currentRank} size={36} />
            <span>
              {game.name} <em style={{ color: rankAccent }}>{rankLabel(game.rp)}</em>
            </span>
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
              ? auth.user
                ? `✓ @${auth.user.username} 프로필 저장됨`
                : '✓ 이 브라우저에 자동 저장됨'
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
        auth={authProps}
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
              onClick={() => navigateToSection(item.targetTab, item.targetSectionId)}
            >
              {item.label} →
            </button>
          ))}
        </div>
      )}
      <div key={tab} className="tab-stage">
        {tab === '대시보드' && (
          <>
            <section className="career-track">
              <div>
                <p className="eyebrow">CAREER PATH</p>
                <h2>광물에서 명전까지</h2>
              </div>
              <div className="milestones">
                <span className="done">랭크 입문</span>
                <span
                  className={seasonQualificationRp(game) >= CAREER_REQUIREMENTS.communityCupRp ? 'done' : ''}
                >
                  최상위 랭커
                </span>
                <span
                  className={game.careerLeague === '마스터즈' || game.careerLeague === 'KEL' ? 'done' : ''}
                >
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
              <button
                onClick={() => {
                  if (nextGoal.actionTab) {
                    navigateToSection(
                      nextGoal.actionTab,
                      nextGoal.actionTab === '팀·로스터' ? 'contract-panel' : undefined,
                    );
                  } else {
                    setSeasonStep(0);
                  }
                }}
              >
                {nextGoal.actionLabel ?? '이번 시즌으로 도전하기'}
              </button>
            </section>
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
            <section className="panel esports-wire" aria-labelledby="esports-wire-title">
              <div className="esports-wire-head">
                <p className="eyebrow">LUMIA ESPORTS WIRE</p>
                <h2 id="esports-wire-title">루미아 e스포츠 속보</h2>
              </div>
              <div className="wire-grid">
                {newsItems.map((item) => (
                  <article key={item.id} className={`wire-card tone-${item.tone}`}>
                    <span className="wire-tag">{item.tag}</span>
                    <h3>{item.headline}</h3>
                    <p>{item.detail}</p>
                  </article>
                ))}
              </div>
            </section>
            <SquadSynergyHud game={game} onGoTeam={() => navigateToSection('팀·로스터')} />
            <ExperimentPoolOverview
              game={game}
              onManagePool={() => navigateToSection('팀·로스터', 'experiment-pool')}
            />
            <RankSnapshot matches={game.matches} title="최근 20경기" compact />
            <details
              className="panel dashboard-details"
              open={detailsOpen}
              onToggle={(event) => setDetailsOpen(event.currentTarget.open)}
            >
              <summary>
                <div>
                  <p className="eyebrow">PLAYER DETAILS</p>
                  <b>
                    {game.main} · 평균 능력치{' '}
                    {Math.round(
                      Object.values(game.stats).reduce((sum, v) => sum + v, 0) /
                        Object.values(game.stats).length,
                    )}{' '}
                    · 성장 중점 {(game.trainingFocus ?? []).map((x) => STAT_LABELS[x]).join('·')}
                  </b>
                </div>
                <span>{detailsOpen ? '세부 능력치 접기' : '세부 능력치 펼치기'}</span>
              </summary>
              <div className="dashboard-details-body">
                <p className="official-note">{game.seasonEvent}</p>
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
        {tab === '시즌·대회' &&
          (competitionsUnlocked ? (
            <>
              <SeasonCenter game={game} />
              <TournamentView game={game} result={result} onChange={applyGameChange} />
            </>
          ) : (
            <CompetitionLockedView game={game} onGoDashboard={() => setTab('대시보드')} />
          ))}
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
            <MilestoneShelf game={game} />
            <HallOfFamePanel game={game} onChange={applyGameChange} />
            <CareerArchivePanel game={game} onChange={applyGameChange} />
            <LeaderboardPanel game={game} session={auth.session} />
          </>
        )}
        {tab === '게임 안내' && <GameGuide />}
      </div>
      {simulatingAction && (
        <div className="season-sim-overlay" role="status" aria-live="polite">
          <div className="season-sim-card">
            <p className="eyebrow">SEASON {seasonInfo(game.season).number} IN PROGRESS</p>
            <strong>
              {SEASON_ACTIONS.find((option) => option.id === simulatingAction)?.title ?? '시즌'} · 12주 진행
              중...
            </strong>
            <i className="season-sim-bar">
              <i />
            </i>
          </div>
        </div>
      )}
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
applyTheme(loadSavedTheme());
createRoot(document.getElementById('root')!).render(
  <ToastProvider>
    <App />
  </ToastProvider>,
);
