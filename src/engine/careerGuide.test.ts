import { describe, expect, it } from 'vitest';
import { backgrounds, roleExperiments, type Background, type Role } from './game';
import {
  CORE_MATCH_STATS,
  ROLE_STAT_PROFILES,
  STAT_GUIDE,
  SUPPORT_STATS,
  recommendStartingFocus,
} from './careerGuide';

describe('careerGuide recommendations', () => {
  it('returns two distinct valid stats for every role and background combination', () => {
    const roles = Object.keys(roleExperiments) as Role[];
    const bgList = Object.keys(backgrounds) as Background[];

    for (const role of roles) {
      for (const background of bgList) {
        const rec = recommendStartingFocus(role, background);
        expect(rec.focus).toHaveLength(2);
        expect(rec.focus[0]).not.toBe(rec.focus[1]);
        expect(STAT_GUIDE[rec.focus[0]]).toBeDefined();
        expect(STAT_GUIDE[rec.focus[1]]).toBeDefined();
        expect(rec.reason.length).toBeGreaterThan(0);
      }
    }
  });

  it('uses role primary stats directly when background has no penalties', () => {
    const rec = recommendStartingFocus('원거리 딜러', '일반 유저');
    expect(rec.focus).toEqual(['physical', 'focus']);
    expect(rec.weaknessStat).toBeNull();
  });

  it('pairs role primary stat with background penalty stat to cover starting weaknesses', () => {
    const physicalMonsterCarry = recommendStartingFocus('근거리 딜러', '피지컬 괴물');
    expect(physicalMonsterCarry.focus).toEqual(['combat', 'macro']);
    expect(physicalMonsterCarry.weaknessStat).toBe('macro');

    const analystAdc = recommendStartingFocus('원거리 딜러', '이론 분석가');
    expect(analystAdc.focus).toEqual(['physical', 'focus']);
    expect(analystAdc.weaknessStat).toBe('physical');

    const otpSupport = recommendStartingFocus('서포터', '원챔 장인');
    expect(otpSupport.focus).toEqual(['teamwork', 'adaptability']);
    expect(otpSupport.weaknessStat).toBe('adaptability');
  });

  it('covers all 8 stats across core match stats and support stats without overlap', () => {
    const all = [...CORE_MATCH_STATS, ...SUPPORT_STATS];
    expect(all).toHaveLength(8);
    expect(new Set(all).size).toBe(8);
    expect(Object.keys(ROLE_STAT_PROFILES)).toHaveLength(6);
  });
});
