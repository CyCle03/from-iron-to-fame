import { seasonInfo, rankLabel, type Action, type Game } from '../engine/game';
import { hasUnlockedCompetitions } from '../engine/careerRules';
import { SEASON_ACTIONS } from '../constants/ui';

type SeasonPlannerProps = {
  game: Game;
  step: number;
  selected: Action;
  onStepChange: (step: number) => void;
  onSelect: (action: Action) => void;
  onRun: (action: Action) => void;
};

export function SeasonPlanner({ game, step, selected, onStepChange, onSelect, onRun }: SeasonPlannerProps) {
  const isFirstSeason = !game.lastSeasonSummary;
  const competitionsUnlocked = hasUnlockedCompetitions(game);
  const plan = SEASON_ACTIONS.find((option) => option.id === selected) ?? SEASON_ACTIONS[0];
  const officialSchedule = !competitionsUnlocked
    ? '미스릴(7,600 RP) 달성 후 개방'
    : game.careerLeague === 'KEL'
      ? 'KEL 7개 일정 자동 진행'
      : game.careerLeague === '솔로'
        ? '자격 충족 시 KeG 자동 참가'
        : '마스터즈 최대 5개 일정 자동 진행';

  return (
    <section className="weekly-plan season-wizard" aria-labelledby="season-plan-title">
      <p className="eyebrow">
        SEASON {seasonInfo(game.season).number} · {step === 0 ? '준비 완료' : '계획 선택'}
      </p>
      <div key={step === 0 ? 'carry' : 'select'} className="wizard-step-stage">
        {step === 0 && (
          <>
            <h2 id="season-plan-title">
              {isFirstSeason ? '첫 시즌, 어떻게 시작할까요?' : '이번 시즌, 지난 운영을 이어갈까요?'}
            </h2>
            <div className="carryover-plan">
              <span>
                <small>{isFirstSeason ? '추천 계획' : '유지할 계획'}</small>
                <b>{plan.title}</b>
              </span>
              <span>
                <small>예상 랭크 경기</small>
                <b>약 {plan.rankedMatches}판</b>
              </span>
              <span>
                <small>성장 방향</small>
                <b>{plan.focus}</b>
              </span>
            </div>
            <p>
              {isFirstSeason
                ? '기본 랭크 게임 계획으로 12주를 바로 시작하거나, 원하는 운영 방향을 고를 수 있습니다.'
                : '변경하지 않으면 지난 시즌과 같은 계획으로 12주를 바로 진행합니다.'}
            </p>
            <div className="wizard-actions">
              <button onClick={() => onStepChange(1)}>계획 변경</button>
              <button className="primary" onClick={() => onRun(plan.id)}>
                {isFirstSeason ? '이 계획으로 첫 시즌 시작' : '지난 계획으로 시즌 진행'}
              </button>
            </div>
          </>
        )}
        {step >= 1 && (
          <>
            <h2 id="season-plan-title">운영 방향 선택</h2>
            <p>
              {competitionsUnlocked
                ? '한 가지를 고르면 12주 랭크·훈련·회복과 공식 일정이 자동 배분됩니다.'
                : '한 가지를 고르면 12주 랭크·훈련·회복 일정이 자동 배분됩니다. 미스릴 달성 전에는 랭크 성장에 집중합니다.'}
            </p>
            <div className="plan-actions">
              {SEASON_ACTIONS.map((option) => (
                <button
                  key={option.id}
                  aria-pressed={selected === option.id}
                  className={selected === option.id ? 'selected' : ''}
                  onClick={() => onSelect(option.id)}
                >
                  <b>{option.title}</b>
                  <small>{option.desc}</small>
                  <span>{option.focus}</span>
                  <em>
                    {option.load} · 랭크 약 {option.rankedMatches}판
                  </em>
                </button>
              ))}
            </div>
            <div className="season-preview">
              <span>
                <small>선택한 계획</small>
                <b>{plan.title}</b>
              </span>
              <span>
                <small>주요 성장</small>
                <b>{plan.focus}</b>
              </span>
              <span>
                <small>랭크 경기</small>
                <b>약 {plan.rankedMatches}판</b>
              </span>
              <span>
                <small>공식 일정</small>
                <b>{officialSchedule}</b>
              </span>
            </div>
            <div className="wizard-actions">
              <button onClick={() => onStepChange(0)}>
                {isFirstSeason ? '기본 계획으로' : '유지로 돌아가기'}
              </button>
              <button className="primary" onClick={() => onRun(plan.id)}>
                이 계획으로 시즌 진행
              </button>
            </div>
          </>
        )}
      </div>
    </section>
  );
}

export function SeasonReport({ game }: { game: Game }) {
  const summary = game.lastSeasonSummary;
  if (!summary) return null;
  const rpChange = summary.rpAfter - summary.rpBefore;
  return (
    <section className="season-report panel">
      <div>
        <p className="eyebrow">SEASON REPORT</p>
        <h2>S{summary.season} 시즌 변화</h2>
        <p>{SEASON_ACTIONS.find((option) => option.id === summary.plan)?.title} 운영 결과</p>
      </div>
      <div className="report-stats">
        <span>
          랭크{' '}
          <b>
            {rankLabel(summary.rpBefore)} → {rankLabel(summary.rpAfter)}
          </b>
        </span>
        <span>
          RP{' '}
          <b className={rpChange >= 0 ? 'up' : 'down'}>
            {rpChange >= 0 ? '+' : ''}
            {rpChange}
          </b>
        </span>
        <span>
          인지도 <b>+{summary.fameGained}</b>
        </span>
        <span>
          랭크 경기 <b>{summary.matches}판</b>
        </span>
        <span>
          최고 순위 <b>{summary.bestPlace ? String(summary.bestPlace) + '위' : '-'}</b>
        </span>
        <span>
          공식 일정 <b>{summary.tournamentEvents}개</b>
        </span>
        <span>
          시즌 운영 <b>{summary.seasonCondition}</b>
        </span>
        <small className="season-condition-note">
          {summary.conditionNote} · 자동 회복 {summary.autoRecoveryWeeks}회
        </small>
      </div>
    </section>
  );
}
