import { CURRENT_SAVE_VERSION, type Game } from '../engine/game';
import { migrateGameSave } from '../engine/save';
import { SAVE_KEY } from '../constants/ui';

export type StorageStatus = 'saved' | 'memory-only' | 'save-failed' | 'remote-synced';

export type ProfileSession = {
  accountId: string;
  displayName?: string;
  provider?: string;
};

export type ProfileSaveEnvelope = {
  schemaVersion: number;
  updatedAt: string;
  accountId: string | null;
  save: Game;
};

export type RemoteProfileTransport = {
  fetchProfile(accountId: string): Promise<unknown | null>;
  saveProfile(accountId: string, envelope: ProfileSaveEnvelope): Promise<void>;
  deleteProfile(accountId: string): Promise<void>;
};

export interface CareerStorageAdapter {
  readonly mode: 'local' | 'remote';
  load(session?: ProfileSession | null): Promise<{ game: Game | null; status: StorageStatus }>;
  save(game: Game, session?: ProfileSession | null): Promise<StorageStatus>;
  remove(session?: ProfileSession | null): Promise<void>;
}

export function profileStorageKey(session?: ProfileSession | null, baseKey = SAVE_KEY): string {
  if (!session?.accountId) return baseKey;
  return `${baseKey}:${session.provider ?? 'account'}:${session.accountId}`;
}

export function buildProfileEnvelope(
  game: Game,
  session?: ProfileSession | null,
  now = new Date(),
): ProfileSaveEnvelope {
  return {
    schemaVersion: CURRENT_SAVE_VERSION,
    updatedAt: now.toISOString(),
    accountId: session?.accountId ?? null,
    save: game,
  };
}

export function parseProfileEnvelope(raw: unknown): Game | null {
  if (raw !== null && typeof raw === 'object' && 'save' in raw) {
    return migrateGameSave((raw as { save: unknown }).save) ?? null;
  }

  return migrateGameSave(raw) ?? null;
}

export function parseProfileJson(text: string): Game | null {
  try {
    return parseProfileEnvelope(JSON.parse(text));
  } catch {
    return null;
  }
}

export function loadLocalCareerSync(storageKey = SAVE_KEY): { game: Game | null; status: StorageStatus } {
  let raw: string | null;

  try {
    raw = localStorage.getItem(storageKey);
  } catch {
    return { game: null, status: 'memory-only' };
  }

  if (!raw) {
    return { game: null, status: 'saved' };
  }

  try {
    const parsed: unknown = JSON.parse(raw);
    const game = parseProfileEnvelope(parsed);

    if (game !== null) {
      return { game, status: 'saved' };
    }
  } catch {
    // Fall through to corrupted key cleanup.
  }

  removeLocalCareerSync(storageKey);
  return { game: null, status: 'saved' };
}

export function saveLocalCareerSync(
  game: Game,
  storageKey = SAVE_KEY,
  previousStatus: StorageStatus = 'saved',
): StorageStatus {
  try {
    const serialized = JSON.stringify(game);
    if (serialized === undefined) {
      return previousStatus === 'memory-only' ? 'memory-only' : 'save-failed';
    }
    localStorage.setItem(storageKey, serialized);
    return 'saved';
  } catch {
    return previousStatus === 'memory-only' ? 'memory-only' : 'save-failed';
  }
}

export function removeLocalCareerSync(storageKey = SAVE_KEY): void {
  try {
    localStorage.removeItem(storageKey);
  } catch {
    // Ignore storage removal failures in restricted environments.
  }
}

export function createLocalCareerStorageAdapter(storageKey = SAVE_KEY): CareerStorageAdapter {
  return {
    mode: 'local',
    async load(): Promise<{ game: Game | null; status: StorageStatus }> {
      return loadLocalCareerSync(storageKey);
    },
    async save(game: Game): Promise<StorageStatus> {
      return saveLocalCareerSync(game, storageKey);
    },
    async remove(): Promise<void> {
      removeLocalCareerSync(storageKey);
    },
  };
}

export function createRemoteCareerStorageAdapter(
  transport: RemoteProfileTransport,
  fallbackLocal: CareerStorageAdapter = createLocalCareerStorageAdapter(),
): CareerStorageAdapter {
  return {
    mode: 'remote',
    async load(session?: ProfileSession | null): Promise<{ game: Game | null; status: StorageStatus }> {
      if (!session?.accountId) {
        return fallbackLocal.load(session);
      }

      try {
        const raw = await transport.fetchProfile(session.accountId);
        if (raw !== null) {
          const migrated = parseProfileEnvelope(raw);
          if (migrated !== null) {
            await fallbackLocal.save(migrated, null);
            return { game: migrated, status: 'remote-synced' };
          }
        }
      } catch {
        // Fall back to the local cache below.
      }

      return fallbackLocal.load(null);
    },
    async save(game: Game, session?: ProfileSession | null): Promise<StorageStatus> {
      if (!session?.accountId) {
        return fallbackLocal.save(game, session);
      }

      const accountId = session.accountId;
      await fallbackLocal.save(game, null);

      try {
        await transport.saveProfile(accountId, buildProfileEnvelope(game, session));
        return 'remote-synced';
      } catch {
        return 'save-failed';
      }
    },
    async remove(session?: ProfileSession | null): Promise<void> {
      if (!session?.accountId) {
        await fallbackLocal.remove(session);
        return;
      }

      const accountId = session.accountId;
      await fallbackLocal.remove(null);

      try {
        await transport.deleteProfile(accountId);
      } catch {
        // Local removal still succeeds if remote deletion fails.
      }
    },
  };
}
