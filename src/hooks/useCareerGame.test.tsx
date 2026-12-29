// @vitest-environment jsdom

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, renderHook } from '@testing-library/react';
import { createGame } from '../engine/game';
import { serializeGameSave } from '../engine/save';
import { SAVE_KEY } from '../constants/ui';
import { useCareerGame } from './useCareerGame';

describe('useCareerGame', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('loads and persists valid saves with saved status', () => {
    const saved = createGame('저장 선수', '골드', '일반 유저', '유키');
    localStorage.setItem(SAVE_KEY, serializeGameSave(saved));

    const { result } = renderHook(() => useCareerGame());
    expect(result.current.game?.name).toBe('저장 선수');
    expect(result.current.storageStatus).toBe('saved');

    const updated = createGame('새 선수', '플래티넘', '일반 유저', '아야');
    act(() => {
      result.current.setGame(updated);
    });

    expect(result.current.game?.name).toBe('새 선수');
    expect(result.current.storageStatus).toBe('saved');
    expect(localStorage.getItem(SAVE_KEY)).toContain('새 선수');
  });

  it('falls back to memory-only mode when localStorage getItem throws SecurityError', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('Storage access blocked', 'SecurityError');
    });

    const { result } = renderHook(() => useCareerGame());
    expect(result.current.game).toBeNull();
    expect(result.current.storageStatus).toBe('memory-only');
  });

  it('keeps state in memory and reports save-failed when setItem throws QuotaExceededError', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('Quota exceeded', 'QuotaExceededError');
    });

    const { result } = renderHook(() => useCareerGame());
    const next = createGame('임시 선수', '실버', '일반 유저', '현우');

    act(() => {
      result.current.setGame(next);
    });

    expect(result.current.game?.name).toBe('임시 선수');
    expect(result.current.storageStatus).toBe('save-failed');
  });

  it('resets state even when removeItem throws', () => {
    const { result } = renderHook(() => useCareerGame());
    const next = createGame('초기화 선수', '아이언', '일반 유저', '유키');

    act(() => {
      result.current.setGame(next);
    });

    vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(() => {
      throw new DOMException('Storage removal blocked', 'SecurityError');
    });

    act(() => {
      result.current.resetGame();
    });

    expect(result.current.game).toBeNull();
  });
});
