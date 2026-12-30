// @vitest-environment jsdom
import { describe, expect, it, beforeEach } from 'vitest';
import { isSoundMuted, playSound, setSoundMuted, toggleSoundMuted } from './soundEngine';

describe('soundEngine', () => {
  beforeEach(() => {
    window.localStorage.clear();
    setSoundMuted(false);
  });

  it('persists mute preference and toggles cleanly', () => {
    expect(isSoundMuted()).toBe(false);
    expect(toggleSoundMuted()).toBe(true);
    expect(isSoundMuted()).toBe(true);
    expect(toggleSoundMuted()).toBe(false);
    expect(isSoundMuted()).toBe(false);
  });

  it('safely returns false in environments without AudioContext or when muted', () => {
    setSoundMuted(true);
    expect(playSound('click')).toBe(false);
    setSoundMuted(false);
    expect(playSound('rankUp')).toBe(false);
  });
});
