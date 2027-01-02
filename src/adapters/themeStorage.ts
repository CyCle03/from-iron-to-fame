export type ThemeId = 'lumia' | 'emerald' | 'crimson' | 'light';

export type ThemePreset = {
  id: ThemeId;
  label: string;
  bgSwatch: string;
  accentSwatch: string;
};

export const THEME_STORAGE_KEY = 'iron-to-fame-theme-v1';

export const THEME_PRESETS: readonly ThemePreset[] = [
  { id: 'lumia', label: '루미아 나이트', bgSwatch: '#0c1020', accentSwatch: '#f4bd55' },
  { id: 'emerald', label: '에메랄드 랩', bgSwatch: '#081716', accentSwatch: '#5de2b5' },
  { id: 'crimson', label: '크림슨 아레나', bgSwatch: '#180d14', accentSwatch: '#ff765d' },
  { id: 'light', label: '클린 라이트', bgSwatch: '#eef3fb', accentSwatch: '#b9770e' },
] as const;

const VALID_THEMES = new Set<ThemeId>(THEME_PRESETS.map((preset) => preset.id));

let memoryTheme: ThemeId = 'lumia';

export function isThemeId(value: unknown): value is ThemeId {
  return typeof value === 'string' && VALID_THEMES.has(value as ThemeId);
}

export function loadSavedTheme(): ThemeId {
  try {
    const raw = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (isThemeId(raw)) {
      memoryTheme = raw;
      return raw;
    }
  } catch {
    return memoryTheme;
  }
  return memoryTheme;
}

export function applyTheme(theme: ThemeId): void {
  if (typeof document !== 'undefined') {
    document.documentElement.dataset.theme = theme;
  }
}

export function setTheme(theme: ThemeId): ThemeId {
  memoryTheme = theme;
  applyTheme(theme);
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // Ignore storage errors in sandboxed iframes
  }
  return theme;
}
