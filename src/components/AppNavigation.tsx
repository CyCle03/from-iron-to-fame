import { useRef, useState } from 'react';
import type { Game } from '../engine/game';
import { hasUnlockedCompetitions } from '../engine/careerRules';
import { NAVIGATION_TABS, type AppView, type NavigationTab } from '../constants/ui';
import {
  getSoundVolume,
  isSoundMuted,
  playSound,
  setSoundVolume,
  toggleSoundMuted,
} from '../adapters/soundEngine';
import { SaveControls } from './SaveControls';
import { AuthControls, type AuthControlsProps } from './AuthControls';
import { FeedbackModal } from './FeedbackModal';
import { ThemeSwitcher } from './ThemeSwitcher';
import { useToast } from './ToastProvider';

type AppNavigationProps = {
  game: Game;
  activeTab: AppView;
  onNavigate: (tab: AppView) => void;
  onImport: (game: Game) => void;
  onReset: () => void;
  onRetire: () => void;
  auth?: AuthControlsProps;
};

const labels: Record<NavigationTab, string> = {
  대시보드: '홈',
  '시즌·대회': '시즌',
  '팀·로스터': '팀',
  '성장·상점': '상점',
  '기록·명전': '기록',
};

export function AppNavigation({
  game,
  activeTab,
  onNavigate,
  onImport,
  onReset,
  onRetire,
  auth,
}: AppNavigationProps) {
  const menuRef = useRef<HTMLDetailsElement>(null);
  const [muted, setMuted] = useState(() => isSoundMuted());
  const [volume, setVolume] = useState(() => Math.round(getSoundVolume() * 100));
  const [showLog, setShowLog] = useState(false);
  const { history, clearHistory } = useToast();
  const competitionsUnlocked = hasUnlockedCompetitions(game);

  const closeMenu = () => {
    if (menuRef.current) menuRef.current.open = false;
  };

  const navigate = (tab: AppView) => {
    playSound('click');
    closeMenu();
    onNavigate(tab);
  };

  const handleToggleSound = () => {
    const nextMuted = toggleSoundMuted();
    setMuted(nextMuted);
    if (!nextMuted) playSound('click');
  };

  return (
    <nav className="app-navigation" aria-label="주요 메뉴">
      <div className="navigation-tabs">
        {NAVIGATION_TABS.map((tab, index) => {
          const isLockedCompetition = tab === '시즌·대회' && !competitionsUnlocked;
          return (
            <button
              key={tab}
              aria-current={activeTab === tab ? 'page' : undefined}
              className={activeTab === tab ? 'active' : ''}
              title={
                isLockedCompetition
                  ? `${tab} (미스릴 또는 인지도 5 달성 시 해금 · 단축키 ${index + 1})`
                  : `${tab} (단축키 ${index + 1})`
              }
              onClick={() => navigate(tab)}
            >
              <span>{isLockedCompetition ? `${labels[tab]} 🔒` : labels[tab]}</span>
              <small>{isLockedCompetition ? `${tab} · 잠금` : tab}</small>
            </button>
          );
        })}
      </div>
      <details ref={menuRef} className="save-menu">
        <summary>더보기{history.length > 0 ? ` (${history.length})` : ''}</summary>
        <div>
          <button
            type="button"
            className={activeTab === '게임 안내' ? 'active' : ''}
            onClick={() => navigate('게임 안내')}
          >
            게임 안내
          </button>
          <button type="button" onClick={handleToggleSound} aria-pressed={!muted}>
            {muted ? '🔇 효과음 꺼짐' : `🔊 효과음 켜짐 (${volume}%)`}
          </button>
          {!muted && (
            <label className="sound-volume-control">
              <small>효과음 크기 ({volume}%)</small>
              <input
                type="range"
                min={0}
                max={100}
                step={10}
                value={volume}
                aria-label="효과음 크기"
                onChange={(event) => {
                  const next = Number(event.target.value);
                  setVolume(next);
                  setSoundVolume(next / 100);
                  playSound('click');
                }}
              />
            </label>
          )}
          <button type="button" onClick={() => setShowLog((prev) => !prev)}>
            {showLog ? '알림 기록 접기' : `최근 알림 (${history.length})`}
          </button>
          {showLog && (
            <div className="notification-center">
              {history.length > 0 ? (
                <>
                  <ul>
                    {history.slice(0, 6).map((item) => (
                      <li key={item.id} className={item.kind}>
                        <small>{item.time}</small>
                        <span>{item.message}</span>
                      </li>
                    ))}
                  </ul>
                  <button type="button" className="subtle-btn" onClick={clearHistory}>
                    알림 기록 비우기
                  </button>
                </>
              ) : (
                <small>최근 알림이 없습니다.</small>
              )}
            </div>
          )}
          <ThemeSwitcher />
          <div onClick={closeMenu}>
            <FeedbackModal game={game} />
            {auth && <AuthControls {...auth} />}
            <SaveControls game={game} onImport={onImport} onReset={onReset} onRetire={onRetire} />
          </div>
        </div>
      </details>
    </nav>
  );
}
