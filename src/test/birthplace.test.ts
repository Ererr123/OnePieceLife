import { describe, expect, it } from 'vitest';
import { BIRTHPLACES, birthplaceLines, getBirthplace, OHARA_EXTRA_YEARS } from '../content/birthplaces';
import { effectsSchema } from '../content/schema';
import {
  advanceMonth,
  BASE_CREATION_POINTS,
  BASE_STAT,
  creationPoints,
  emptyStats,
  newLife,
  pointsForStats,
  resolveChoice,
  SAVE_VERSION,
} from '../engine/life';
import { getContent } from '../content/loader';
import { INITIAL_META } from '../engine/meta';
import { migrateGame } from '../engine/save';
import { computePrestige } from '../engine/meta';
import {
  AMBER_LEAD_DEATH_AGE,
  CANON_START_YEAR,
  DEFAULT_BIRTH_YEAR,
  OHARA_BUSTER_CALL_YEAR,
  ROBIN_BIRTH_YEAR,
  ROBIN_FIRST_BOUNTY,
} from '../engine/timeline';
import { REGIONS, type GameState, type NewLifeInput } from '../engine/types';
import { produce } from 'immer';
import { EMPTY_CONTENT as EMPTY, fixtureContent, freshLife, freshV9, lifeInput, passYear, playLife } from './fixtures';

const statsWith = (k: keyof ReturnType<typeof emptyStats>, n: number) => ({ ...emptyStats(), [k]: n });

describe('birthplace data', () => {
  it('has unique ids', () => {
    const ids = BIRTHPLACES.map((b) => b.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it.each(BIRTHPLACES.map((b) => [b.id, b] as const))('%s has valid effects and is affordable', (_, b) => {
    expect(() => effectsSchema.parse(b.effects)).not.toThrow();
    expect(REGIONS).toContain(b.region);
    expect(birthplaceLines(b).length).toBeGreaterThan(0);
    expect(pointsForStats(INITIAL_META, { birthplace: b.id })).toBeGreaterThanOrEqual(0);
  });

  it('matches the designed costs', () => {
    const cost = (id: string) => getBirthplace(id).cost;
    expect(BASE_CREATION_POINTS).toBe(20);
    expect(cost('loguetown')).toBe(0);
    expect(cost('skypiea')).toBe(6);
    expect(cost('amazon_lily')).toBe(6);
    expect(cost('water_7')).toBe(3);
    expect(cost('dressrosa')).toBe(-3);
    expect(cost('mary_geoise')).toBe(12);
    expect(cost('fishman_island')).toBe(6);
  });

  it('throws on unknown ids', () => {
    expect(() => getBirthplace('atlantis')).toThrow(/Unknown birthplace/);
    expect(() => freshLife({ birthplace: 'atlantis' })).toThrow();
  });
});

describe('point budget', () => {
  it('a paid birthplace reduces stat points', () => {
    expect(pointsForStats(INITIAL_META, { birthplace: 'mary_geoise' })).toBe(8);
    const eight = { ...emptyStats(), charisma: 6, strength: 1 }; // 7 + 1 points
    expect(() => freshLife({ birthplace: 'mary_geoise', allocation: eight })).not.toThrow();
    expect(() => freshLife({ birthplace: 'mary_geoise', allocation: { ...eight, strength: 2 } })).toThrow(/Too many/);
  });

  it('a hard-start birthplace grants extra points', () => {
    expect(pointsForStats(INITIAL_META, { birthplace: 'dressrosa' })).toBe(23);
    // Two scores bought to 15 cost 9 points each, and a 13 costs 5.
    const full = { ...emptyStats(), strength: 7, agility: 7, intellect: 5 };
    expect(() => freshLife({ birthplace: 'dressrosa', allocation: full })).not.toThrow();
    expect(() => freshLife({ birthplace: 'dressrosa', allocation: { ...full, charisma: 1 } })).toThrow(/Too many/);
  });

  it('prestige bonus points stack with the birthplace budget', () => {
    const meta = { ...INITIAL_META, totalPrestigeEarned: 25 };
    expect(pointsForStats(meta, { birthplace: 'skypiea' })).toBe(creationPoints(meta) - 6);
    expect(pointsForStats(meta, { birthplace: 'skypiea' })).toBe(19);
  });

  it('rejects negative allocations used to farm points', () => {
    const allocation = { ...emptyStats(), strength: -5, agility: 20 };
    expect(() => newLife(lifeInput({ allocation }), INITIAL_META)).toThrow(/Negative/);
  });
});

describe('forced traits', () => {
  it.each([
    ['skypiea', 'skypiean'],
    ['fishman_island', 'fishman'],
    ['mary_geoise', 'celestial_dragon'],
    ['elbaf', 'giant'],
    ['zou', 'mink'],
    ['alabasta', 'human'],
    ['ohara', 'human'],
    ['loguetown', 'human'],
    ['water_7', 'human'],
  ] as const)('%s -> race %s', (birthplace, race) => {
    expect(freshLife({ birthplace }).character.race).toBe(race);
  });

  it('Amazon Lily forces female even if male is picked', () => {
    expect(freshLife({ birthplace: 'amazon_lily', gender: 'male' }).character.gender).toBe('female');
  });

  it('Amazon Lily also forces female over non-binary', () => {
    expect(freshLife({ birthplace: 'amazon_lily', gender: 'nonbinary' }).character.gender).toBe('female');
  });

  it('non-binary is a valid choice and can gate events', () => {
    const s = freshLife({ gender: 'nonbinary' });
    expect(s.character.gender).toBe('nonbinary');
    const content = fixtureContent([
      { id: 'nb', title: 'NB', text: 'x', priority: true, conditions: { gender: 'nonbinary' }, effects: {} },
    ]);
    expect(advanceMonth(s, content).eventHistory.nb).toBeDefined();
    expect(advanceMonth(freshLife({ gender: 'male' }), content).eventHistory.nb).toBeUndefined();
  });

  it('other birthplaces respect the chosen gender', () => {
    expect(freshLife({ birthplace: 'wano', gender: 'female' }).character.gender).toBe('female');
    expect(freshLife({ birthplace: 'wano', gender: 'male' }).character.gender).toBe('male');
  });
});

describe('birthplace effects', () => {
  it('applies stat bonuses on top of base + allocation', () => {
    const s = freshLife({ birthplace: 'amazon_lily', pastLife: 'unemployed', allocation: statsWith('strength', 2) });
    expect(s.character.stats.strength).toBe(BASE_STAT + 2 + 2);
    expect(s.character.stats.willpower).toBe(BASE_STAT + 3);
  });

  it('applies penalties without going below zero', () => {
    const s = freshLife({ birthplace: 'mary_geoise' });
    expect(s.character.stats.strength).toBe(BASE_STAT - 2);
    expect(s.character.stats.endurance).toBe(BASE_STAT - 2);
  });

  it('applies berries, reputation and flags', () => {
    const noble = freshLife({ birthplace: 'mary_geoise' }).character;
    expect(noble.berries).toBe(500_000_000);
    expect(noble.reputation).toEqual({ marines: 40, pirates: -30, revolutionaries: -50 });
    expect(noble.flags.world_noble).toBe(true);

    const flevance = freshLife({ birthplace: 'flevance' }).character;
    expect(flevance.flags.amber_lead_syndrome).toBe(true);
    expect(flevance.health).toBe(80);
  });

  it('sets region from birthplace and names it in the intro', () => {
    const s = freshLife({ birthplace: 'wano' });
    expect(s.character.region).toBe('new_world');
    expect(s.log[0]!.text).toContain('Wano Country');
  });

  it('every birthplace can live a full life', () => {
    for (const b of BIRTHPLACES) {
      const s = playLife(fixtureContent([]), 1, 400, { birthplace: b.id });
      expect(s.character.birthplace).toBe(b.id);
      expect(s.character.alive, b.id).toBe(false);
    }
  });
});

describe('event conditions on birthplace', () => {
  const content = fixtureContent([
    { id: 'dressrosa_coup', title: 'Coup', text: 'x', priority: true, conditions: { birthplace: ['dressrosa'] }, effects: {} },
    { id: 'kuja_only', title: 'Kuja', text: 'x', priority: true, conditions: { gender: 'female', region: ['calm_belt'] }, effects: {} },
  ]);

  it('fire only for matching characters', () => {
    expect(advanceMonth(freshLife({ birthplace: 'dressrosa' }), content).eventHistory.dressrosa_coup).toBeDefined();
    expect(advanceMonth(freshLife({ birthplace: 'loguetown' }), content).eventHistory.dressrosa_coup).toBeUndefined();
    expect(advanceMonth(freshLife({ birthplace: 'amazon_lily' }), content).eventHistory.kuja_only).toBeDefined();
  });

  it('content referencing an unknown birthplace fails validation', () => {
    expect(() =>
      fixtureContent([{ id: 'bad', title: 'B', text: 'x', conditions: { birthplace: ['atlantis'] } }]),
    ).toThrow(/Unknown birthplace "atlantis"/);
  });
});

describe('Ohara route', () => {
  const ohara = () => freshLife({ birthplace: 'ohara' });

  it('costs 15, leaving 5 stat points', () => {
    expect(getBirthplace('ohara').cost).toBe(15);
    expect(pointsForStats(INITIAL_META, { birthplace: 'ohara' })).toBe(5);
    expect(() => freshLife({ birthplace: 'ohara', allocation: statsWith('intellect', 5) })).not.toThrow();
    expect(() => freshLife({ birthplace: 'ohara', allocation: statsWith('intellect', 6) })).toThrow(/Too many/);
  });

  it('starts at the same age as every other route', () => {
    expect(ohara().character.age).toBe(freshLife().character.age);
  });

  it('is born earlier than every other route', () => {
    const others = BIRTHPLACES.filter((b) => b.id !== 'ohara').map(
      (b) => freshLife({ birthplace: b.id }).character.birthYear,
    );
    expect(ohara().character.birthYear).toBeLessThan(Math.min(...others));
  });

  it('is 6 at the Buster Call and 26 at the start of canon', () => {
    const ch = ohara().character;
    expect(OHARA_BUSTER_CALL_YEAR - ch.birthYear).toBe(6);
    expect(CANON_START_YEAR - ch.birthYear).toBe(26);
  });

  it('gets 4 extra years of play before canon, shown in its perks', () => {
    const extra = freshLife().date.year - ohara().date.year;
    expect(extra).toBe(4);
    expect(OHARA_EXTRA_YEARS).toBe(extra);
    expect(birthplaceLines(getBirthplace('ohara')).join(' ')).toContain('+4 extra years');
  });

  it('is younger than Robin', () => {
    expect(ohara().character.birthYear).toBeGreaterThan(ROBIN_BIRTH_YEAR);
  });

  it('starts during the Buster Call', () => {
    const s = ohara();
    expect(s.date.year).toBe(OHARA_BUSTER_CALL_YEAR);
    expect(s.character.age).toBe(s.date.year - s.character.birthYear);
    expect(s.log[0]!.text).toMatch(/Buster Call/);
  });

  it('reaches age 26 in 1522 after aging up', () => {
    let s = ohara();
    while (s.date.year < CANON_START_YEAR) s = passYear(s, EMPTY);
    expect(s.character.age).toBe(26);
  });

  it("starts with Robin's bounty, Poneglyph reading and Robin as an ally", () => {
    const ch = ohara().character;
    expect(ch.bounty).toBe(ROBIN_FIRST_BOUNTY);
    expect(ch.startingBounty).toBe(ROBIN_FIRST_BOUNTY);
    expect(ch.flags).toMatchObject({ poneglyph_reading: true, robin_ally: true });
    expect(ch.region).toBe('west_blue');
  });

  it('gives no prestige for the bounty it was born with', () => {
    const s = ohara();
    const loguetown = produce(freshLife(), (d) => {
      d.character.age = s.character.age;
    });
    expect(computePrestige(s)).toBe(computePrestige(loguetown));
    const earned = produce(s, (d) => {
      d.character.bounty += 10_000_000;
    });
    expect(computePrestige(earned)).toBeGreaterThan(computePrestige(s));
  });
});

describe('other routes keep the default timeline', () => {
  it.each(BIRTHPLACES.filter((b) => b.id !== 'ohara').map((b) => [b.id]))('%s is 22 at canon start', (id) => {
    const ch = freshLife({ birthplace: id }).character;
    expect(ch.birthYear).toBe(DEFAULT_BIRTH_YEAR);
    expect(CANON_START_YEAR - ch.birthYear).toBe(22);
  });

  it('a default MC actually reaches 22 in 1522 by aging up', () => {
    let s = freshLife();
    while (s.date.year < CANON_START_YEAR) s = passYear(s, EMPTY);
    expect(s.character.age).toBe(22);
  });
});

describe('save migration', () => {
  it('drops a v1 life (no birthplace data) instead of crashing', () => {
    const v1 = { ...freshLife(), version: 1 };
    expect(migrateGame(v1)).toBeNull();
  });

  it('upgrades a v3 life: removed Long tribes become Human, variant races get a default type', () => {
    const v3 = (race: string, over: Partial<NewLifeInput> = {}) => {
      const { raceVariant: _, ...character } = freshV9(over).character;
      return { ...freshV9(over), version: 3, character: { ...character, race } } as unknown as GameState;
    };
    const longarm = migrateGame(v3('longarm'))!;
    expect(longarm.character.race).toBe('human');
    expect(longarm.character.raceVariant).toBeNull();
    const mink = migrateGame(v3('mink', { birthplace: 'zou', race: 'mink' }))!;
    expect(mink.character.raceVariant).toBe('rabbit');
    expect(mink.version).toBe(SAVE_VERSION);
  });

  it('upgrades a v2 life by adding startingBounty = 0', () => {
    const { startingBounty: _, ...character } = freshV9().character;
    const v2 = { ...freshV9(), version: 2, character } as unknown as GameState;
    const migrated = migrateGame(v2)!;
    expect(migrated.version).toBe(SAVE_VERSION);
    expect(migrated.character.startingBounty).toBe(0);
  });
});

describe('Amber Lead Syndrome', () => {
  const content = getContent();
  const flevance = () => freshLife({ birthplace: 'flevance' });
  /** Lives birthday to birthday, always picking the given choice when an event asks. */
  const live = (s: GameState, years: number, choice: number) => {
    for (let i = 0; i < years && s.character.alive; i++) {
      const age = s.character.age;
      while (s.character.alive && s.character.age === age) {
        s = advanceMonth(s, content);
        while (s.pendingEvent) s = resolveChoice(s, content, choice);
      }
    }
    return s;
  };

  it(`kills at ${AMBER_LEAD_DEATH_AGE} if never cured`, () => {
    const s = live(flevance(), 20, 1); // always "hide the patches"
    expect(s.character.alive).toBe(false);
    expect(s.character.causeOfDeath).toBe('Amber Lead Syndrome');
    expect(s.character.age).toBe(AMBER_LEAD_DEATH_AGE);
  });

  it('warns every year how long is left', () => {
    const s = live(flevance(), 1, 1);
    expect(s.log.some((l) => l.text.includes(`you have ${AMBER_LEAD_DEATH_AGE - 7} years left`))).toBe(true);
  });

  it('a cure clears it, and the life goes on past the deadline', () => {
    const cured = produce(flevance(), (d) => {
      d.character.flags.amber_lead_syndrome = false;
    });
    const s = live(cured, AMBER_LEAD_DEATH_AGE - 6 + 2, 0);
    expect(s.character.alive).toBe(true);
    expect(s.character.age).toBe(AMBER_LEAD_DEATH_AGE + 2);
  });

  it('the treatment event can succeed', () => {
    let cures = 0;
    for (let seed = 1; seed <= 40; seed++) {
      const s = live(freshLife({ birthplace: 'flevance', seed }), AMBER_LEAD_DEATH_AGE - 6, 0);
      if (s.character.flags.cured_amber_lead) {
        cures++;
        expect(s.character.alive).toBe(true);
      }
    }
    expect(cures).toBeGreaterThan(0);
  });

  it('nobody else gets it', () => {
    expect(freshLife({ birthplace: 'loguetown' }).character.flags.amber_lead_syndrome).toBeUndefined();
  });
});
