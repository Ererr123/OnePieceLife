import { produce } from 'immer';
import { describe, expect, it } from 'vitest';
import { checkConditions } from '../engine/conditions';
import { applyEffects, describeEffects, STAT_MAX, STAT_MIN } from '../engine/effects';
import { nextRandom, Rng } from '../engine/rng';
import { DEFAULT_BIRTH_YEAR, DEFAULT_START_AGE } from '../engine/timeline';
import { freshLife } from './fixtures';

describe('conditions', () => {
  const s = produce(freshLife(), (d) => {
    d.character.stats.strength = 20;
    d.character.bounty = 1000;
    d.character.flags.path = 'pirate';
    d.worldFlags.luffy_at_sea = true;
  });

  it('passes with no conditions', () => expect(checkConditions(s, undefined)).toBe(true));

  it.each([
    [{ age: { min: 6, max: 6 } }, true],
    [{ age: { min: 7 } }, false],
    [{ year: { max: DEFAULT_BIRTH_YEAR + DEFAULT_START_AGE - 1 } }, false],
    [{ year: { min: DEFAULT_BIRTH_YEAR + DEFAULT_START_AGE } }, true],
    [{ region: ['east_blue'] }, true],
    [{ birthplace: ['loguetown'] }, true],
    [{ birthplace: ['wano'] }, false],
    [{ race: ['human'] }, true],
    [{ race: ['fishman'] }, false],
    [{ gender: 'male' }, true],
    [{ gender: 'female' }, false],
    [{ region: ['north_blue'] }, false],
    [{ stats: { strength: { min: 20 } } }, true],
    [{ stats: { strength: { min: 21 } } }, false],
    [{ bounty: { min: 1 } }, true],
    [{ berries: { min: 1_000_000 } }, false],
    [{ flags: { path: 'pirate' } }, true],
    [{ flags: { path: 'marine' } }, false],
    [{ notFlags: ['path'] }, false],
    [{ notFlags: ['missing'] }, true],
    [{ worldFlags: { luffy_at_sea: true } }, true],
    [{ notWorldFlags: ['luffy_at_sea'] }, false],
    [{ hasDevilFruit: false }, true],
    [{ hasDevilFruit: true }, false],
  ] as const)('%j -> %s', (cond, expected) => {
    expect(checkConditions(s, cond as never)).toBe(expected);
  });

  it('requires all conditions to pass', () => {
    expect(checkConditions(s, { age: { min: 6 }, region: ['west_blue'] })).toBe(false);
  });
});

describe('effects', () => {
  it('clamps stats, health, berries, bounty and reputation', () => {
    const s = produce(freshLife(), (d) => {
      applyEffects(d, {
        stats: { strength: 999, agility: -999 },
        health: 50,
        berries: -1_000_000,
        bounty: -10,
        reputation: { marines: 500, pirates: -500 },
      });
    });
    const ch = s.character;
    expect(ch.stats.strength).toBe(STAT_MAX);
    expect(ch.stats.agility).toBe(STAT_MIN);
    expect(ch.health).toBe(100);
    expect(ch.berries).toBe(0);
    expect(ch.bounty).toBe(0);
    expect(ch.reputation).toMatchObject({ marines: 100, pirates: -100 });
  });

  it('sets flags and world flags', () => {
    const s = produce(freshLife(), (d) => applyEffects(d, { flags: { a: 1 }, worldFlags: { b: true } }));
    expect(s.character.flags.a).toBe(1);
    expect(s.worldFlags.b).toBe(true);
  });

  it('only grants the first devil fruit', () => {
    const s = produce(freshLife(), (d) => {
      applyEffects(d, { devilFruit: 'First' });
      applyEffects(d, { devilFruit: 'Second' });
    });
    expect(s.character.devilFruit).toBe('First');
  });

  it('kills on death effect', () => {
    const s = produce(freshLife(), (d) => applyEffects(d, { death: 'Testing' }));
    expect(s.character).toMatchObject({ alive: false, health: 0, causeOfDeath: 'Testing' });
  });

  it('describes effects for the log', () => {
    expect(describeEffects({ stats: { strength: 2 }, health: -5 })).toBe('+2 strength, -5 health');
    expect(describeEffects(undefined)).toBe('');
  });
});

describe('rng', () => {
  it('is deterministic and in [0, 1)', () => {
    expect(nextRandom(123)).toEqual(nextRandom(123));
    const r = new Rng(5);
    for (let i = 0; i < 1000; i++) {
      const v = r.next();
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
    }
  });

  it('int() stays in range and hits both ends', () => {
    const r = new Rng(9);
    const seen = new Set<number>();
    for (let i = 0; i < 500; i++) seen.add(r.int(1, 3));
    expect([...seen].sort()).toEqual([1, 2, 3]);
  });

  it('weighted() never picks zero-weight items', () => {
    const r = new Rng(1);
    for (let i = 0; i < 200; i++) {
      expect(r.weighted(['a', 'b'], (x) => (x === 'a' ? 0 : 1))).toBe('b');
    }
    expect(r.weighted([], () => 1)).toBeUndefined();
  });
});
