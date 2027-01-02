import { useState } from 'react';
import { THEME_PRESETS, loadSavedTheme, setTheme, type ThemeId } from '../adapters/themeStorage';
import { playSound } from '../adapters/soundEngine';

type ThemeSwitcherProps = {
  compact?: boolean;
  onSelect?: (theme: ThemeId) => void;
};

export function ThemeSwitcher({ compact = false, onSelect }: ThemeSwitcherProps) {
  const [current, setCurrent] = useState<ThemeId>(() => loadSavedTheme());

  const handleSelect = (theme: ThemeId) => {
    playSound('click');
    setTheme(theme);
    setCurrent(theme);
    onSelect?.(theme);
  };

  return (
    <div
      className={compact ? 'theme-switcher is-compact' : 'theme-switcher'}
      role="group"
      aria-label="배경 테마 선택"
    >
      {!compact && <small className="theme-switcher-label">배경 테마</small>}
      <div className="theme-swatch-grid">
        {THEME_PRESETS.map((preset) => (
          <button
            key={preset.id}
            type="button"
            className={current === preset.id ? 'theme-swatch active' : 'theme-swatch'}
            aria-pressed={current === preset.id}
            onClick={() => handleSelect(preset.id)}
          >
            <span
              className="swatch-dot"
              style={{ background: preset.bgSwatch, borderColor: preset.accentSwatch }}
              aria-hidden="true"
            />
            <span>{preset.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
