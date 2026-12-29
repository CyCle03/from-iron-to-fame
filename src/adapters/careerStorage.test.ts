// @vitest-environment jsdom

import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CURRENT_SAVE_VERSION, createGame } from '../engine/game';
import {
  buildProfileEnvelope,
  createRemoteCareerStorageAdapter,
  loadLocalCareerSync,
  parseProfileEnvelope,
  parseProfileJson,
  saveLocalCareerSync,
  type ProfileSaveEnvelope,
  type RemoteProfileTransport,
} from './careerStorage';

beforeEach(() => {
  localStorage.clear();
});

describe('careerStorage', () => {
  it('round-trips profile envelopes and raw save objects', () => {
    const game = createGame('프로필 선수', '골드', '일반 유저', '유키');
    const now = new Date('2026-12-30T00:00:00.000Z');
    const session = {
      accountId: 'account-1',
      displayName: 'Alex',
      provider: 'lumia-worlds',
    };

    const envelope = buildProfileEnvelope(game, session, now);

    expect(envelope.schemaVersion).toBe(CURRENT_SAVE_VERSION);
    expect(envelope.updatedAt).toBe('2026-12-30T00:00:00.000Z');
    expect(envelope.accountId).toBe('account-1');
    expect(envelope.save).toEqual(game);

    expect(parseProfileEnvelope(envelope)).toEqual(game);
    expect(parseProfileEnvelope(game)).toEqual(game);
    expect(parseProfileJson(JSON.stringify(envelope))).toEqual(game);

    const anonymousEnvelope = buildProfileEnvelope(game, null, now);
    expect(anonymousEnvelope.accountId).toBeNull();
  });

  it('loads a remote profile when logged in, caches it locally, and reports remote-synced', async () => {
    const game = createGame('클라우드 선수', '플래티넘', '피지컬 괴물', '아야');
    const session = { accountId: 'account-1' };
    const envelope = buildProfileEnvelope(game, session);

    const transport: RemoteProfileTransport = {
      fetchProfile: vi.fn(async () => envelope),
      saveProfile: vi.fn(async () => {}),
      deleteProfile: vi.fn(async () => {}),
    };

    const adapter = createRemoteCareerStorageAdapter(transport);
    const result = await adapter.load(session);

    expect(result.status).toBe('remote-synced');
    expect(result.game).toEqual(game);
    expect(transport.fetchProfile).toHaveBeenCalledWith('account-1');

    const cached = loadLocalCareerSync();
    expect(cached.status).toBe('saved');
    expect(cached.game).toEqual(game);
  });

  it('falls back to the local save when remote fetch throws', async () => {
    const localGame = createGame('로컬 선수', '실버', '일반 유저', '현우');
    saveLocalCareerSync(localGame);

    const session = { accountId: 'account-2' };
    const transport: RemoteProfileTransport = {
      fetchProfile: vi.fn(async () => {
        throw new Error('offline');
      }),
      saveProfile: vi.fn(async () => {}),
      deleteProfile: vi.fn(async () => {}),
    };

    const adapter = createRemoteCareerStorageAdapter(transport);
    const result = await adapter.load(session);

    expect(result.status).toBe('saved');
    expect(result.game).toEqual(localGame);
    expect(transport.fetchProfile).toHaveBeenCalledWith('account-2');
  });

  it('saves to remote with an envelope when logged in and delegates to local when logged out', async () => {
    const game = createGame('동기화 선수', '다이아몬드', '이론 분석가', '유키');
    const session = { accountId: 'account-3' };

    const saveProfile = vi.fn(async (accountId: string, envelope: ProfileSaveEnvelope) => {
      void accountId;
      void envelope;
    });
    const transport: RemoteProfileTransport = {
      fetchProfile: vi.fn(async () => null),
      saveProfile,
      deleteProfile: vi.fn(async () => {}),
    };

    const adapter = createRemoteCareerStorageAdapter(transport);
    const remoteStatus = await adapter.save(game, session);

    expect(remoteStatus).toBe('remote-synced');
    expect(saveProfile).toHaveBeenCalledTimes(1);

    const firstCall = saveProfile.mock.calls[0];
    expect(firstCall).toBeDefined();
    if (firstCall) {
      const [accountId, envelope] = firstCall;
      expect(accountId).toBe('account-3');
      expect(envelope.schemaVersion).toBe(CURRENT_SAVE_VERSION);
      expect(envelope.accountId).toBe('account-3');
      expect(envelope.save).toEqual(game);
    }

    const loggedOutGame = createGame('게스트 선수', '아이언', '일반 유저', '아야');
    const localStatus = await adapter.save(loggedOutGame, null);

    expect(localStatus).toBe('saved');
    expect(saveProfile).toHaveBeenCalledTimes(1);
    expect(loadLocalCareerSync().game).toEqual(loggedOutGame);
  });
});
