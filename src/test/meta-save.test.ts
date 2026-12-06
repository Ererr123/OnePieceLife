import { produce } from 'immer';
import { describe, expect, it } from 'vitest';
import { SAVE_VERSION } from '../engine/life';
import { ACHIEVEMENTS, computePrestige, endLife, INITIAL_META, newAchievements } from '../engine/meta';
import { exportSave, importSave, migrateGame, migrateMeta } from '../engine/save';
import { EMPTY_CONTENT, freshLife, playLife } from './fixtures';

describe('prestige', () => {
  it('rewards age, bounty and canon changes', () => {
    const base = freshLife();
    const better = produce(base, (d) => {
      d.character.age = 40;
      d.character.bounty = 100_000_000;
      d.worldFlags.changed_something = true;
      d.worldFlags.not_a_change = true;
    });
    expect(computePrestige(better)).toBe(8 + 16 + 5);
    expect(computePrestige(better)).toBeGreaterThan(computePrestige(base));
  });

  it('endLife accumulates meta progress', () => {
    const dead = playLife(EMPTY_CONTENT, 1);
    const m1 = endLife(dead, INITIAL_META);
    const m2 = endLife(dead, m1);
    expect(m2.livesLived).toBe(2);
    expect(m2.totalPrestigeEarned).toBe(computePrestige(dead) * 2);
    expect(m2.oldestAge).toBe(dead.character.age);
  });
});

describe('achievements', () => {
  it('have unique ids', () => {
    const ids = ACHIEVEMENTS.map((a) => a.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('unlock once and are not re-reported', () => {
    const s = produce(freshLife(), (d) => {
      d.character.age = 17;
    });
    const first = newAchievements(s, INITIAL_META);
    expect(first).toEqual(expect.arrayContaining(['teenager', 'adult']));
    expect(newAchievements(s, { ...INITIAL_META, achievements: first })).toEqual([]);
  });
});

describe('saves', () => {
  it('round-trips game and meta through export/import', () => {
    const game = playLife(EMPTY_CONTENT, 9, 10);
    const meta = { ...INITIAL_META, prestige: 12, achievements: ['teenager'] };
    expect(importSave(exportSave(game, meta))).toEqual({ game, meta });
  });

  it('handles an empty game slot', () => {
    expect(importSave(exportSave(null, INITIAL_META)).game).toBeNull();
  });

  it('rejects non-save files', () => {
    expect(() => importSave('{"hello":1}')).toThrow(/Not a One Piece Life save/);
    expect(() => importSave('not json')).toThrow();
  });

  it('refuses saves from a newer version', () => {
    const future = { ...freshLife(), version: SAVE_VERSION + 1 };
    expect(() => migrateGame(future)).toThrow(/newer version/);
  });

  it('fills missing meta fields with defaults', () => {
    expect(migrateMeta({ prestige: 3 })).toEqual({ ...INITIAL_META, prestige: 3 });
    expect(migrateMeta(undefined)).toEqual(INITIAL_META);
  });
});
