import { useRef, useState, type ChangeEvent } from 'react';
import {
  backgrounds,
  createGame,
  previewStartingStats,
  ranks,
  roleDescriptions,
  roleExperiments,
  type Background,
  type Game,
  type Rank,
  type Role,
  type StatKey,
} from '../engine/game';
import { STAT_LABELS } from '../constants/ui';
import { randomChoice } from '../engine/random';
import { parseProfileJson } from '../adapters/careerStorage';
import { playSound } from '../adapters/soundEngine';
import { AuthControls, type AuthControlsProps } from './AuthControls';
import { RoleIcon, TierEmblem } from './GameBadges';

type CreateCareerProps = { onCreate: (game: Game) => void; auth?: AuthControlsProps };

export function CreateCareer({ onCreate, auth }: CreateCareerProps) {
  const [step, setStep] = useState(0);
  const [name, setName] = useState('루미아 신인');
  const [rank, setRank] = useState<Rank>('아이언');
  const [background, setBackground] = useState<Background>('일반 유저');
  const [role, setRole] = useState<Role>('근거리 딜러');
  const [selectedExperiment, setSelectedExperiment] = useState('');
  const [focusA, setFocusA] = useState<StatKey>('physical');
  const [focusB, setFocusB] = useState<StatKey>('macro');
  const [importError, setImportError] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);

  const goToStep = (nextStep: number) => {
    playSound('click');
    setStep(nextStep);
    if (
      typeof window !== 'undefined' &&
      typeof window.scrollTo === 'function' &&
      !navigator.userAgent.includes('jsdom')
    ) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const chooseRole = (nextRole: Role) => {
    setRole(nextRole);
    setSelectedExperiment('');
  };

  const begin = () => {
    const candidates = roleExperiments[role];
    const main = selectedExperiment || randomChoice(candidates);
    onCreate(createGame(name.trim() || '루미아 신인', rank, background, role, main, [focusA, focusB]));
  };

  const quickStart = () => {
    const randomBg = randomChoice(Object.keys(backgrounds) as Background[]);
    const randomRole = randomChoice(Object.keys(roleExperiments) as Role[]);
    const randomMain = randomChoice(roleExperiments[randomRole]);
    onCreate(createGame('루미아 신인', '아이언', randomBg, randomRole, randomMain, ['physical', 'macro']));
  };

  const handleImportFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setImportError(false);
    try {
      const imported = parseProfileJson(await file.text());
      if (imported) onCreate(imported);
      else setImportError(true);
    } catch {
      setImportError(true);
    } finally {
      if (fileInput.current) fileInput.current.value = '';
    }
  };

  const startingPreview = previewStartingStats(rank, background);

  return (
    <main className="create wizard">
      <p className="eyebrow">선수 만들기 · {step + 1}/4</p>
      <h1>
        광물에서 <em>명전까지</em>
      </h1>
      <p className="lead">
        아이언 신인에서 마스터즈·KEL·명예의 전당까지 도전하는 이터널 리턴 e스포츠 선수 육성 시뮬레이션
      </p>
      {step === 0 && (
        <div className="quick-start-bar">
          <button type="button" className="primary" onClick={quickStart}>
            ⚡ 빠른 시작 (랜덤 신인)
          </button>
          <button type="button" onClick={() => fileInput.current?.click()}>
            저장 파일 불러오기
          </button>
          {auth && <AuthControls {...auth} />}
          <input
            ref={fileInput}
            type="file"
            accept="application/json,.json"
            hidden
            onChange={(event) => void handleImportFile(event)}
          />
        </div>
      )}
      {importError && (
        <p className="form-error" role="alert">
          불러올 수 없는 저장 파일입니다. JSON 백업 파일을 확인해 주세요.
        </p>
      )}
      <section>
        {step === 0 && (
          <>
            <h2>선수 프로필</h2>
            <label>
              선수 닉네임
              <input value={name} onChange={(event) => setName(event.target.value)} maxLength={12} />
            </label>
            <label>
              <span className="rank-select-heading">
                시작 랭크 <TierEmblem rank={rank} size={20} />
              </span>
              <select value={rank} onChange={(event) => setRank(event.target.value as Rank)}>
                {ranks.map((item) => (
                  <option key={item}>{item}</option>
                ))}
              </select>
            </label>
            <div className="selection-heading">
              <div>
                <b>선수 배경</b>
                <small aria-live="polite">현재 선택 · {background}</small>
              </div>
              <button
                type="button"
                onClick={() =>
                  setBackground(
                    randomChoice(Object.keys(backgrounds) as Background[], Math.random, background),
                  )
                }
              >
                🎲 배경 랜덤
              </button>
            </div>
            <div className="backgrounds">
              {Object.entries(backgrounds).map(([key, value]) => {
                const entries = Object.entries(value.buffs) as [StatKey, number][];
                return (
                  <button
                    type="button"
                    key={key}
                    className={background === key ? 'selected' : ''}
                    onClick={() => setBackground(key as Background)}
                  >
                    <b>{key}</b>
                    <span className="buff-list">
                      {entries.length > 0 ? (
                        entries.map(([statKey, delta]) => (
                          <em key={statKey} className={delta > 0 ? 'buff-up' : 'buff-down'}>
                            {STAT_LABELS[statKey]} {delta > 0 ? `+${delta}` : delta}
                          </em>
                        ))
                      ) : (
                        <em className="buff-neutral">모든 능력치 균등 (±0)</em>
                      )}
                    </span>
                  </button>
                );
              })}
            </div>
            <div className="ovr-preview" aria-live="polite">
              <div className="ovr-badge">
                <small>초기 OVR</small>
                <b>{startingPreview.overall}</b>
              </div>
              <div className="ovr-core-stats">
                {(['physical', 'combat', 'macro', 'judgement'] as StatKey[]).map((key) => (
                  <span key={key}>
                    <small>{STAT_LABELS[key]}</small>
                    <b>{startingPreview.stats[key]}</b>
                  </span>
                ))}
              </div>
            </div>
          </>
        )}
        {step === 1 && (
          <>
            <h2>플레이 역할군</h2>
            <p>역할군을 고른 뒤 주력 실험체를 직접 지정하거나 무작위로 배정받을 수 있습니다.</p>
            <div className="selection-heading">
              <div>
                <b>선호 역할</b>
                <small aria-live="polite">현재 선택 · {role}</small>
              </div>
              <button
                type="button"
                onClick={() =>
                  chooseRole(randomChoice(Object.keys(roleExperiments) as Role[], Math.random, role))
                }
              >
                🎲 역할군 랜덤
              </button>
            </div>
            <fieldset className="roles">
              {Object.keys(roleExperiments).map((item) => (
                <button
                  type="button"
                  key={item}
                  className={role === item ? 'selected' : ''}
                  onClick={() => chooseRole(item as Role)}
                >
                  <b className="inline-role-label">
                    <RoleIcon role={item as Role} size={16} /> {item}
                  </b>
                  <small>
                    {roleDescriptions[item as Role]} · {roleExperiments[item as Role].length}명
                  </small>
                  <span className="role-roster">
                    {roleExperiments[item as Role].slice(0, 6).join(' · ')}
                    {roleExperiments[item as Role].length > 6 ? ' 외' : ''}
                  </span>
                </button>
              ))}
            </fieldset>
            <label className="experiment-select">
              주력 실험체 (선택)
              <select
                value={selectedExperiment}
                onChange={(event) => setSelectedExperiment(event.target.value)}
              >
                <option value="">역할군 내 무작위 배정 (추천)</option>
                {roleExperiments[role].map((experiment) => (
                  <option key={experiment} value={experiment}>
                    {experiment}
                  </option>
                ))}
              </select>
            </label>
          </>
        )}
        {step === 2 && (
          <>
            <h2>성장 중점</h2>
            <p>시즌 시작 이벤트로 바뀔 수 있지만, 초기 성장 방향을 정합니다.</p>
            <div className="focus-select">
              <label>
                중점 1
                <select value={focusA} onChange={(event) => setFocusA(event.target.value as StatKey)}>
                  {Object.entries(STAT_LABELS).map(([key, label]) => (
                    <option key={key} value={key}>
                      {label}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                중점 2
                <select value={focusB} onChange={(event) => setFocusB(event.target.value as StatKey)}>
                  {Object.entries(STAT_LABELS).map(([key, label]) => (
                    <option key={key} value={key} disabled={key === focusA}>
                      {label}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <div className="ovr-preview" aria-live="polite">
              <div className="ovr-badge">
                <small>초기 OVR</small>
                <b>{startingPreview.overall}</b>
              </div>
              <div className="ovr-core-stats">
                {(['physical', 'combat', 'macro', 'judgement'] as StatKey[]).map((key) => (
                  <span key={key}>
                    <small>{STAT_LABELS[key]}</small>
                    <b>{startingPreview.stats[key]}</b>
                  </span>
                ))}
              </div>
            </div>
          </>
        )}
        {step === 3 && (
          <>
            <h2>커리어 시작</h2>
            <div className="wizard-summary">
              <b>{name || '루미아 신인'}</b>
              <span>
                {rank} · {background} · {role} · 초기 OVR {startingPreview.overall}
              </span>
              <span>주력 실험체 · {selectedExperiment || '역할군 내 무작위 배정'}</span>
              <span>
                성장 중점 · {STAT_LABELS[focusA]} · {STAT_LABELS[focusB]}
              </span>
              <small>3인 스쿼드와 초기 팀원 조합은 커리어 시작 시 정해집니다.</small>
            </div>
            <div className="ovr-preview" aria-live="polite">
              <div className="ovr-badge">
                <small>초기 OVR</small>
                <b>{startingPreview.overall}</b>
              </div>
              <div className="ovr-core-stats">
                {(['physical', 'combat', 'macro', 'judgement'] as StatKey[]).map((key) => (
                  <span key={key}>
                    <small>{STAT_LABELS[key]}</small>
                    <b>{startingPreview.stats[key]}</b>
                  </span>
                ))}
              </div>
            </div>
          </>
        )}
        <div className="wizard-actions">
          {step > 0 && (
            <button type="button" onClick={() => goToStep(step - 1)}>
              이전
            </button>
          )}
          {step < 3 ? (
            <button type="button" className="primary" onClick={() => goToStep(step + 1)}>
              다음
            </button>
          ) : (
            <button type="button" className="primary" onClick={begin}>
              커리어 시작
            </button>
          )}
        </div>
      </section>
      <p className="official-note fan-disclaimer">
        이 게임은 이터널 리턴 IP를 활용한 비공식 팬 시뮬레이션이며, 님블뉴런의 공식 콘텐츠가 아닙니다. 등장
        팀·선수·대회 기록은 게임용 가상 시뮬레이션입니다.
      </p>
    </main>
  );
}
