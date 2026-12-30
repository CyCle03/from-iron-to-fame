// @vitest-environment jsdom
import { describe, expect, it, beforeEach } from 'vitest';
import {
  getSoundVolume,
  isSoundMuted,
  playSound,
  setSoundMuted,
  setSoundVolume,
  toggleSoundMuted,
} from './soundEngine';

describe('soundEngine', () => {
  beforeEach(() => {
    window.localStorage.clear();
    setSoundMuted(false);
    setSoundVolume(0.7);
  });

  it('clamps and persists sound volume', () => {
    expect(getSoundVolume()).toBe(0.7);
    expect(setSoundVolume(1.5)).toBe(1);
    expect(getSoundVolume()).toBe(1);
    expect(setSoundVolume(-0.2)).toBe(0);
    expect(getSoundVolume()).toBe(0);
    expect(playSound('click')).toBe(false);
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
