import { produce } from 'immer';
import { describe, expect, it } from 'vitest';
import { BIRTHPLACES, getBirthplace } from '../content/birthplaces';
import { getRace, RACES_DATA } from '../content/races';
import { effectsSchema } from '../content/schema';
import { compatibleBirthplaces } from '../content/compatibility';
import { BASE_CREATION_POINTS, BASE_STAT, emptyStats, newLife, pointsForStats, raceCost } from '../engine/life';
import { computePrestige, INITIAL_META, MAX_PRESTIGE_AGE } from '../engine/meta';
import { RACES, type Race } from '../engine/types';
import { EMPTY_CONTENT, freshLife, lifeInput, playLife } from './fixtures';

const selectable = RACES_DATA.filter((r) => r.selectable);
/** Races with their own point cost (i.e. not tied to a homeland). */
const priced = RACES_DATA.filter((r) => r.cost !== undefined);
/** A birthplace this race can be born in (its homeland, else Loguetown). */
const homeOf = (race: Race) => getRace(race).homelands?.[0] ?? 'loguetown';
const REQUESTED: Race[] = [
  'human',
  'merfolk',
  'mink',
  'dwarf',
  'lunarian',
  'giant',
  'buccaneer',
  'skypiean',
  'fishman',
  'oni',
];

describe('race data', () => {
  it('defines every race id exactly once', () => {
    expect(RACES_DATA.map((r) => r.id).sort()).toEqual([...RACES].sort());
  });

  it('includes every requested race as selectable', () => {
    for (const id of REQUESTED) expect(getRace(id).selectable, id).toBe(true);
  });

  it.each(RACES_DATA.map((r) => [r.id, r] as const))('%s has valid effects and text', (_, r) => {
    expect(() => effectsSchema.parse(r.effects)).not.toThrow();
    expect(r.blurb.length).toBeGreaterThan(0);
    expect(r.advantages.length).toBeGreaterThan(0);
  });

  it('human is free; Lunarian is the most expensive', () => {
    expect(getRace('human').cost).toBe(0);
    const maxCost = Math.max(...priced.map((r) => r.cost!));
    expect(getRace('lunarian').cost).toBe(maxCost);
    expect(priced.filter((r) => r.cost === maxCost)).toHaveLength(1);
  });

  it('races whose homeland only allows native races have no cost of their own; all others do', () => {
    for (const r of RACES_DATA) {
      const priceIncluded = r.homelands?.every((h) => getBirthplace(h).nativeRaces?.includes(r.id));
      if (priceIncluded) expect(r.cost, r.id).toBeUndefined();
      else expect(r.cost, r.id).toBeTypeOf('number');
    }
  });

  it('Dwarves cost 2 at Dressrosa, on top of its +3 hard-start grant', () => {
    expect(getRace('dwarf').cost).toBe(2);
    expect(pointsForStats(INITIAL_META, { birthplace: 'dressrosa', race: 'dwarf' })).toBe(BASE_CREATION_POINTS + 3 - 2);
    expect(pointsForStats(INITIAL_META, { birthplace: 'dressrosa', race: 'human' })).toBe(BASE_CREATION_POINTS + 3);
  });

  it('the Long tribes are gone and Oni can be born anywhere', () => {
    expect(RACES_DATA.map((r) => r.id)).not.toContain('longarm');
    expect(RACES_DATA.map((r) => r.id)).not.toContain('longleg');
    expect(getRace('oni').homelands).toBeUndefined();
  });

  it('every non-human selectable race has at least one drawback', () => {
    for (const r of selectable.filter((r) => r.id !== 'human')) {
      expect(r.drawbacks.length, r.id).toBeGreaterThan(0);
    }
  });

  it('Celestial Dragon is not selectable', () => {
    expect(getRace('celestial_dragon').selectable).toBe(false);
  });

  it('throws on unknown ids', () => {
    expect(() => getRace('elf')).toThrow(/Unknown race/);
  });
});

describe('race costs', () => {
  it.each(priced.filter((r) => r.selectable).map((r) => [r.id, r.cost!] as const))(
    '%s costs %i from the stat budget',
    (id, cost) => {
      expect(pointsForStats(INITIAL_META, { birthplace: 'loguetown', race: id })).toBe(BASE_CREATION_POINTS - cost);
    },
  );

  it('a cost-free homeland race at its homeland costs only the birthplace', () => {
    for (const r of RACES_DATA.filter((r) => r.homelands && r.cost === undefined)) {
      for (const home of r.homelands!) {
        expect(pointsForStats(INITIAL_META, { birthplace: home, race: r.id }), `${r.id}@${home}`).toBe(BASE_CREATION_POINTS - getBirthplace(home).cost);
      }
    }
  });

  it('every selectable race is affordable in at least one birthplace it can be born in', () => {
    for (const r of selectable) {
      const ok = compatibleBirthplaces(r.id).some((b) => pointsForStats(INITIAL_META, { birthplace: b, race: r.id }) >= 0);
      expect(ok, r.id).toBe(true);
    }
  });

  it('enforces the combined birthplace + race budget', () => {
    const allocation = { ...emptyStats(), strength: 6, agility: 1 };
    // Lunarian (12) + 8 stat points (7 + 1) = 20, exactly the budget.
    expect(() => freshLife({ race: 'lunarian', allocation })).not.toThrow();
    expect(() => freshLife({ race: 'lunarian', allocation: { ...allocation, agility: 2 } })).toThrow(/Too many/);
  });

  it('rejects combos that cost more than the budget (Ohara + Lunarian)', () => {
    expect(pointsForStats(INITIAL_META, { birthplace: 'ohara', race: 'lunarian' })).toBeLessThan(0);
    expect(() => freshLife({ birthplace: 'ohara', race: 'lunarian' })).toThrow(/Not enough points/);
  });

  it('prestige points can unlock expensive combos', () => {
    const meta = { ...INITIAL_META, totalPrestigeEarned: 35 }; // +7 points
    expect(pointsForStats(meta, { birthplace: 'ohara', race: 'lunarian' })).toBe(0);
    expect(() => newLife(lifeInput({ birthplace: 'ohara', race: 'lunarian' }), meta)).not.toThrow();
  });

  it('a hard-start birthplace can fund a race', () => {
    expect(pointsForStats(INITIAL_META, { birthplace: 'dressrosa', race: 'lunarian' })).toBe(BASE_CREATION_POINTS + 3 - 12);
  });
});

describe('native races', () => {
  const restricted = BIRTHPLACES.filter((b) => b.nativeRaces);

  it.each(restricted.map((b) => [b.id, b.nativeRaces![0]!] as const))(
    '%s defaults a non-native pick to %s and waives race cost',
    (bp, race) => {
      expect(raceCost(bp, 'lunarian')).toBe(0);
      const s = freshLife({ birthplace: bp, race: 'lunarian' });
      expect(s.character.race).toBe(race);
      expect(pointsForStats(INITIAL_META, { birthplace: bp, race: 'lunarian' })).toBe(BASE_CREATION_POINTS - getBirthplace(bp).cost);
    },
  );

  it('Fish-Man Island allows a choice of Fish-Man or Merfolk', () => {
    expect(freshLife({ birthplace: 'fishman_island', race: 'fishman' }).character.race).toBe('fishman');
    expect(freshLife({ birthplace: 'fishman_island', race: 'merfolk' }).character.race).toBe('merfolk');
  });

  it('Celestial Dragon can only come from Mary Geoise', () => {
    expect(() => freshLife({ race: 'celestial_dragon' })).toThrow(/only be born in Mary Geoise/);
    expect(freshLife({ birthplace: 'mary_geoise' }).character.race).toBe('celestial_dragon');
  });

  it('stacks race and birthplace stats without double-counting', () => {
    // Fish-Man race: +3 str, +2 end. Manta Ray type: +2 agility only. Fish-Man Island: +1 willpower only.
    const ch = freshLife({ birthplace: 'fishman_island', race: 'fishman', raceVariant: 'manta_ray', pastLife: 'unemployed' })
      .character;
    expect(ch.stats.strength).toBe(BASE_STAT + 3);
    expect(ch.stats.endurance).toBe(BASE_STAT + 2);
    expect(ch.stats.willpower).toBe(BASE_STAT + 1);
    expect(ch.reputation.marines).toBe(-10);
  });
});

describe('canonical traits', () => {
  const ch = (race: Race) => freshLife({ race, birthplace: homeOf(race) }).character;

  it('Lunarian: tough, hunted by the World Government and Marines', () => {
    const c = ch('lunarian');
    expect(c.stats.endurance).toBe(BASE_STAT + 3);
    expect(c.flags).toMatchObject({ lunarian_flame: true, hunted_by_world_government: true });
    expect(c.reputation.marines).toBeLessThanOrEqual(-30);
  });

  it('Buccaneer: hunted by the World Government', () => {
    expect(ch('buccaneer').flags.hunted_by_world_government).toBe(true);
  });

  it('Oni: feared, but not hunted by the World Government', () => {
    const c = ch('oni');
    expect(c.flags.hunted_by_world_government).toBeUndefined();
    expect(c.reputation.marines).toBe(0);
  });

  it('Merfolk: breathes underwater, no legs until 30, slave-trade target', () => {
    expect(ch('merfolk').flags).toMatchObject({
      breathes_underwater: true,
      merfolk_tail: true,
      slave_trade_target: true,
    });
  });

  it('Fish-Man: breathes underwater and faces prejudice', () => {
    const c = ch('fishman');
    expect(c.flags).toMatchObject({ breathes_underwater: true, faces_human_prejudice: true });
    expect(c.reputation.marines).toBeLessThan(0);
  });

  it('Mink: Electro and Sulong', () => {
    expect(ch('mink').flags).toMatchObject({ electro: true, sulong_form: true });
  });

  it('Dwarf: fast but gullible', () => {
    const c = ch('dwarf');
    // Dwarves are born in Dressrosa (+1 agility from the birthplace).
    expect(c.stats.agility).toBe(BASE_STAT + 3 + 1);
    expect(c.stats.intellect).toBe(BASE_STAT - 2);
    expect(c.flags.gullible).toBe(true);
  });

  it('Three-Eye: third eye for Poneglyphs', () => {
    expect(ch('three_eye').flags.third_eye).toBe(true);
  });

  it('Human has no modifiers: stats come only from base + birthplace', () => {
    expect(getRace('human').effects).toEqual({});
    // Water 7 gives +2 intellect, +1 strength; nothing else should move.
    const c = freshLife({ race: 'human', birthplace: 'water_7', pastLife: 'unemployed' }).character;
    expect(c.stats).toEqual({ ...emptyStats(BASE_STAT), intellect: BASE_STAT + 2, strength: BASE_STAT + 1 });
  });

  it('Giants have a normal lifespan', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const giant = freshLife({ race: 'giant', birthplace: 'elbaf', seed }).character;
      expect(giant.lifespan).toBeLessThan(120);
    }
  });

  it('Lunarians can conceal their race, and are not marked as instantly recognizable', () => {
    const r = getRace('lunarian');
    expect(r.drawbacks.join(' ')).not.toMatch(/recognizable/i);
    expect(ch('lunarian').flags.can_conceal_race).toBe(true);
  });
});

describe('race variants', () => {
  it.each(['mink', 'fishman'] as const)('%s offers several types', (race) => {
    const variants = getRace(race).variants!;
    expect(variants.length).toBeGreaterThanOrEqual(2);
    expect(new Set(variants.map((v) => v.id)).size).toBe(variants.length);
    for (const v of variants) expect(() => effectsSchema.parse(v.effects)).not.toThrow();
  });

  it('only Mink and Fish-Man have variants', () => {
    expect(RACES_DATA.filter((r) => r.variants).map((r) => r.id).sort()).toEqual(['fishman', 'mink']);
  });

  it('defaults to the first variant', () => {
    const c = freshLife({ race: 'mink', birthplace: 'zou' }).character;
    expect(c.raceVariant).toBe(getRace('mink').variants![0]!.id);
  });

  it('applies the chosen variant on top of the race', () => {
    const rabbit = freshLife({ race: 'mink', birthplace: 'zou', raceVariant: 'rabbit' }).character;
    const bear = freshLife({ race: 'mink', birthplace: 'zou', raceVariant: 'bear' }).character;
    expect(rabbit.raceVariant).toBe('rabbit');
    expect(rabbit.flags.mink_leap).toBe(true);
    expect(bear.flags.thick_fur).toBe(true);
    expect(rabbit.stats.agility - bear.stats.agility).toBe(2); // +1 vs -1
    // Race traits still apply to every variant.
    expect(bear.flags.electro).toBe(true);
  });

  it('Fish-Man types carry their signature traits', () => {
    const at = (raceVariant: string) =>
      freshLife({ race: 'fishman', birthplace: 'fishman_island', raceVariant }).character.flags;
    expect(at('shark').shark_teeth).toBe(true);
    expect(at('octopus').six_arms).toBe(true);
    expect(at('whale_shark').commands_whale_sharks).toBe(true);
  });

  it('races without variants store null, and ignore a stray variant id', () => {
    expect(freshLife({ race: 'human' }).character.raceVariant).toBeNull();
    // e.g. "shark" left over after switching from Fish-Man to Merfolk
    expect(freshLife({ birthplace: 'fishman_island', race: 'merfolk', raceVariant: 'shark' }).character.raceVariant).toBeNull();
  });

  it('a variant id from a different race falls back to the default', () => {
    const c = freshLife({ race: 'mink', birthplace: 'zou', raceVariant: 'shark' }).character;
    expect(c.raceVariant).toBe('rabbit');
  });
});

describe('every race can play a full life', () => {
  it.each(selectable.map((r) => [r.id]))('%s', (race) => {
    const s = playLife(EMPTY_CONTENT, 3, 400, { race, birthplace: homeOf(race) });
    expect(s.character.race).toBe(race);
    expect(s.character.alive).toBe(false);
  });
});

describe('prestige age cap', () => {
  it('long-lived races cannot farm prestige past the cap', () => {
    const at = (age: number) =>
      computePrestige(
        produce(freshLife({ race: 'giant', birthplace: 'elbaf' }), (d) => {
          d.character.age = age;
        }),
      );
    expect(at(250)).toBe(at(MAX_PRESTIGE_AGE));
    expect(at(MAX_PRESTIGE_AGE)).toBeGreaterThan(at(50));
  });
});
