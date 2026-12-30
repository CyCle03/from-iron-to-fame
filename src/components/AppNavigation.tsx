import { useRef } from 'react';
import type { Game } from '../engine/game';
import { NAVIGATION_TABS, type AppView, type NavigationTab } from '../constants/ui';
import { SaveControls } from './SaveControls';
import { AuthControls, type AuthControlsProps } from './AuthControls';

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

  const closeMenu = () => {
    if (menuRef.current) menuRef.current.open = false;
  };

  const navigate = (tab: AppView) => {
    closeMenu();
    onNavigate(tab);
  };

  return (
    <nav className="app-navigation" aria-label="주요 메뉴">
      <div className="navigation-tabs">
        {NAVIGATION_TABS.map((tab) => (
          <button
            key={tab}
            aria-current={activeTab === tab ? 'page' : undefined}
            className={activeTab === tab ? 'active' : ''}
            onClick={() => navigate(tab)}
          >
            <span>{labels[tab]}</span>
            <small>{tab}</small>
          </button>
        ))}
      </div>
      <details ref={menuRef} className="save-menu">
        <summary>더보기</summary>
        <div onClick={closeMenu}>
          <button className={activeTab === '게임 안내' ? 'active' : ''} onClick={() => navigate('게임 안내')}>
            게임 안내
          </button>
          {auth && <AuthControls {...auth} />}
          <SaveControls game={game} onImport={onImport} onReset={onReset} onRetire={onRetire} />
        </div>
      </details>
    </nav>
  );
}
