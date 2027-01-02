// @vitest-environment jsdom

import { beforeEach, describe, expect, it } from 'vitest';
import { THEME_STORAGE_KEY, applyTheme, loadSavedTheme, setTheme } from './themeStorage';

describe('themeStorage', () => {
  beforeEach(() => {
    window.localStorage.clear();
    delete document.documentElement.dataset.theme;
    setTheme('lumia');
  });

  it('persists and applies selected theme to document root', () => {
    setTheme('emerald');
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe('emerald');
    expect(document.documentElement.dataset.theme).toBe('emerald');
    expect(loadSavedTheme()).toBe('emerald');

    setTheme('light');
    expect(document.documentElement.dataset.theme).toBe('light');
    expect(loadSavedTheme()).toBe('light');
  });

  it('falls back safely on invalid stored theme values', () => {
    window.localStorage.setItem(THEME_STORAGE_KEY, 'unknown-theme');
    applyTheme('lumia');
    expect(loadSavedTheme()).toBe('lumia');
  });
});
