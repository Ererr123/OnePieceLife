import { describe, expect, it } from 'vitest';
import { BIRTHPLACES, BIRTHPLACES_BY_ID, getBirthplace } from '../content/birthplaces';
import {
  compatibleBirthplaces,
  compatibleRaces,
  fallbackRace,
  isCompatible,
  raceConflict,
  resolveRace,
} from '../content/compatibility';
import { getRace, RACES_DATA } from '../content/races';
import { newLife } from '../engine/life';
import { INITIAL_META } from '../engine/meta';
import { freshLife, lifeInput } from './fixtures';

describe('examples from the design', () => {
  it('a Lunarian cannot be a world noble', () => {
    expect(raceConflict('mary_geoise', 'lunarian')).toMatch(/Celestial Dragons/);
    // Picking Mary Geoise with Lunarian chosen yields a Celestial Dragon, never a Lunarian noble.
    expect(freshLife({ birthplace: 'mary_geoise', race: 'lunarian' }).character.race).toBe('celestial_dragon');
  });

  it("a Giant can't be born in Loguetown", () => {
    expect(raceConflict('loguetown', 'giant')).toMatch(/only be born in Elbaf/);
    expect(() => freshLife({ birthplace: 'loguetown', race: 'giant' })).toThrow(/Elbaf/);
  });
});

describe('homelands', () => {
  it.each([
    ['giant', 'elbaf'],
    ['mink', 'zou'],
    ['fishman', 'fishman_island'],
    ['merfolk', 'fishman_island'],
    ['skypiean', 'skypiea'],
    ['dwarf', 'dressrosa'],
    ['celestial_dragon', 'mary_geoise'],
  ] as const)('%s is only born in %s', (race, home) => {
    expect(compatibleBirthplaces(race)).toEqual([home]);
    expect(() => freshLife({ birthplace: home, race })).not.toThrow();
  });

  it('races without a homeland can be born in any unrestricted birthplace', () => {
    for (const race of ['human', 'lunarian', 'buccaneer', 'three_eye', 'oni'] as const) {
      const allowed = compatibleBirthplaces(race);
      for (const b of BIRTHPLACES.filter((b) => !b.nativeRaces)) expect(allowed, `${race}@${b.id}`).toContain(b.id);
    }
  });
});

describe('restricted birthplaces', () => {
  it.each([
    ['mary_geoise', ['celestial_dragon']],
    ['amazon_lily', ['human']],
    ['fishman_island', ['fishman', 'merfolk']],
    ['skypiea', ['skypiean']],
    ['elbaf', ['giant']],
    ['zou', ['mink']],
  ] as const)('%s only allows %j', (bp, races) => {
    expect(compatibleRaces(bp).sort()).toEqual([...races].sort());
  });

  it('Amazon Lily rejects non-human races with a Kuja explanation', () => {
    expect(raceConflict('amazon_lily', 'oni')).toMatch(/Kuja/);
    expect(freshLife({ birthplace: 'amazon_lily', race: 'lunarian' }).character.race).toBe('human');
  });

  it('every restricted birthplace explains its rule', () => {
    for (const b of BIRTHPLACES.filter((b) => b.nativeRaces)) expect(b.raceRule, b.id).toBeTruthy();
  });
});

describe('data integrity', () => {
  it('every homeland is a real birthplace that accepts the race', () => {
    for (const r of RACES_DATA) {
      for (const home of r.homelands ?? []) {
        expect(BIRTHPLACES_BY_ID.has(home), `${r.id} → ${home}`).toBe(true);
        expect(isCompatible(home, r.id), `${r.id} → ${home}`).toBe(true);
      }
    }
  });

  it('every native race of a birthplace is actually compatible with it', () => {
    for (const b of BIRTHPLACES) {
      for (const race of b.nativeRaces ?? []) expect(isCompatible(b.id, race), `${b.id}/${race}`).toBe(true);
    }
  });

  it('every race has somewhere to be born; every birthplace has someone to be born there', () => {
    for (const r of RACES_DATA) expect(compatibleBirthplaces(r.id).length, r.id).toBeGreaterThan(0);
    for (const b of BIRTHPLACES) expect(compatibleRaces(b.id).length, b.id).toBeGreaterThan(0);
  });

  it('a non-selectable race is only reachable through a native birthplace', () => {
    for (const r of RACES_DATA.filter((r) => !r.selectable)) {
      for (const bp of compatibleBirthplaces(r.id)) {
        expect(getBirthplace(bp).nativeRaces, `${r.id}@${bp}`).toContain(r.id);
      }
    }
  });
});

describe('the engine and the rules agree on every combination', () => {
  const combos = BIRTHPLACES.flatMap((b) => RACES_DATA.map((r) => [b.id, r.id] as const));
  // Plenty of prestige so only compatibility, not the point budget, decides.
  const rich = { ...INITIAL_META, totalPrestigeEarned: 1000 };

  it.each(combos)('%s + %s', (bp, race) => {
    const resolved = resolveRace(bp, race);
    const attempt = () => newLife(lifeInput({ birthplace: bp, race }), rich);
    if (isCompatible(bp, resolved)) {
      expect(attempt().character.race).toBe(resolved);
    } else {
      expect(attempt).toThrow(raceConflict(bp, resolved)!);
    }
  });
});

describe('fallbackRace (used when the player switches birthplace)', () => {
  it('keeps a compatible pick', () => {
    expect(fallbackRace('loguetown', 'lunarian')).toBe('lunarian');
  });

  it('uses the native race on restricted birthplaces', () => {
    expect(fallbackRace('elbaf', 'lunarian')).toBe('giant');
    expect(fallbackRace('fishman_island', 'merfolk')).toBe('merfolk');
  });

  it('resets a homeland-locked race to Human elsewhere', () => {
    expect(fallbackRace('loguetown', 'giant')).toBe('human');
    expect(getRace(fallbackRace('water_7', 'dwarf')).id).toBe('human');
  });

  it('Oni can now be born outside Wano', () => {
    expect(fallbackRace('loguetown', 'oni')).toBe('oni');
    expect(isCompatible('water_7', 'oni')).toBe(true);
  });
});
