import { useCallback, useEffect, useState } from 'react';
import type { Game } from '../engine/game';
import {
  loadLocalCareerSync,
  profileStorageKey,
  removeLocalCareerSync,
  saveLocalCareerSync,
  type CareerStorageAdapter,
  type ProfileSession,
  type StorageStatus,
} from '../adapters/careerStorage';

export type { ProfileSession, StorageStatus };

export type UseCareerGameOptions = {
  adapter?: CareerStorageAdapter;
  session?: ProfileSession | null;
};

export function useCareerGame(options?: UseCareerGameOptions) {
  const adapter = options?.adapter;
  const session = options?.session ?? null;
  const storageKey = profileStorageKey(session);

  const [initialState] = useState(() => loadLocalCareerSync(storageKey));
  const [game, setGameState] = useState<Game | null>(initialState.game);
  const [storageStatus, setStorageStatus] = useState<StorageStatus>(initialState.status);
  const [loadedKey, setLoadedKey] = useState(storageKey);

  useEffect(() => {
    if (adapter && adapter.mode === 'remote' && session?.accountId) {
      let cancelled = false;
      void adapter.load(session).then((loaded) => {
        if (cancelled) return;
        if (loaded.game) setGameState(loaded.game);
        setStorageStatus(loaded.status);
      });
      return () => {
        cancelled = true;
      };
    }

    if (loadedKey === storageKey) return;
    let cancelled = false;
    void Promise.resolve(loadLocalCareerSync(storageKey)).then((loaded) => {
      if (cancelled) return;
      setLoadedKey(storageKey);
      if (loaded.game) {
        setGameState(loaded.game);
        setStorageStatus(loaded.status);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [adapter, session, storageKey, loadedKey]);

  const setGame = useCallback(
    (next: Game | null) => {
      setGameState(next);
      if (!next) return;

      if (adapter && adapter.mode === 'remote' && session?.accountId) {
        void adapter.save(next, session).then((nextStatus) => {
          setStorageStatus(nextStatus);
        });
        return;
      }

      setStorageStatus((previous) => saveLocalCareerSync(next, storageKey, previous));
    },
    [adapter, session, storageKey],
  );

  const resetGame = useCallback(() => {
    setGameState(null);
    if (adapter && adapter.mode === 'remote' && session?.accountId) {
      void adapter.remove(session);
      return;
    }
    removeLocalCareerSync(storageKey);
  }, [adapter, session, storageKey]);

  const syncProfile = useCallback(async () => {
    if (!adapter) return;
    const loaded = await adapter.load(session);
    if (loaded.game) setGameState(loaded.game);
    setStorageStatus(loaded.status);
  }, [adapter, session]);

  return {
    game,
    setGame,
    resetGame,
    storageStatus,
    storageMode: adapter?.mode ?? 'local',
    syncProfile,
  };
}
