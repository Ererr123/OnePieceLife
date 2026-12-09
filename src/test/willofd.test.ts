import { describe, expect, it } from 'vitest';
import { BIRTHPLACES } from '../content/birthplaces';
import { RACES_DATA } from '../content/races';
import { effectsSchema } from '../content/schema';
import { WILL_OF_D, willOfDConflict } from '../content/willOfD';
import { compatibleRaces } from '../content/compatibility';
import { checkConditions } from '../engine/conditions';
import { BASE_STAT, emptyStats, newLife, pointsForStats, SAVE_VERSION } from '../engine/life';
import { INITIAL_META } from '../engine/meta';
import { displayName } from '../engine/names';
import { importSave, migrateGame, migratePersisted } from '../engine/save';
import type { GameState } from '../engine/types';
import { fixtureContent, freshLife, freshV9, lifeInput, playLife } from './fixtures';

const RICH = { ...INITIAL_META, totalPrestigeEarned: 1000 };

describe('displayName', () => {
  it('puts the D. between family and given name', () => {
    expect(displayName('Monkey Luffy', true)).toBe('Monkey D. Luffy');
    expect(displayName('Portgas Ace', true)).toBe('Portgas D. Ace');
    expect(displayName('Marshall Teach Jr', true)).toBe('Marshall D. Teach Jr');
  });
  it('prefixes a single name and trims whitespace', () => {
    expect(displayName('Luffy', true)).toBe('D. Luffy');
    expect(displayName('  Monkey   Luffy ', true)).toBe('Monkey D. Luffy');
  });
  it('leaves names alone without the Will', () => {
    expect(displayName('Monkey Luffy', false)).toBe('Monkey Luffy');
  });
});

describe('Will of D. data', () => {
  it('has valid effects that match its text', () => {
    expect(effectsSchema.safeParse(WILL_OF_D.effects).success).toBe(true);
    expect(WILL_OF_D.advantages.join(' ')).toContain(`+${WILL_OF_D.effects.stats?.willpower} Willpower`);
    expect(WILL_OF_D.cost).toBe(5);
  });
  it('only Celestial Dragons are barred', () => {
    for (const r of RACES_DATA) {
      expect(!!willOfDConflict(r.id), r.id).toBe(r.id === 'celestial_dragon');
    }
  });
});

describe('buying the Will of D.', () => {
  it('costs its points from the stat budget', () => {
    expect(pointsForStats(INITIAL_META, { birthplace: 'loguetown', race: 'human', willOfD: true })).toBe(
      pointsForStats(INITIAL_META, { birthplace: 'loguetown', race: 'human' }) - WILL_OF_D.cost,
    );
  });

  it('applies willpower and flags, and is off by default', () => {
    const plain = freshLife();
    const d = freshLife({ willOfD: true });
    expect(plain.character.willOfD).toBe(false);
    expect(plain.character.flags.will_of_d).toBeUndefined();
    expect(d.character.willOfD).toBe(true);
    expect(d.character.stats.willpower).toBe(plain.character.stats.willpower + 2);
    expect(d.character.flags).toMatchObject({
      will_of_d: true,
      conquerors_haki_aptitude: true,
      smiles_at_death: true,
      watched_by_world_government: true,
    });
  });

  it('keeps the stored name plain but shows the D. in the intro', () => {
    const s = freshLife({ name: 'Monkey Luffy', willOfD: true });
    expect(s.character.name).toBe('Monkey Luffy');
    expect(s.log[0]!.text).toContain('Monkey D. Luffy');
    const ohara = newLife(lifeInput({ name: 'Nico Olvia', birthplace: 'ohara', willOfD: true }), RICH);
    expect(ohara.log[0]!.text).toContain('Nico D. Olvia');
  });

  it('rejects overspending once the Will is paid for', () => {
    expect(pointsForStats(INITIAL_META, { birthplace: 'loguetown', race: 'human', willOfD: true })).toBe(15);
    const alloc = { ...emptyStats(), strength: 7, agility: 4, endurance: 2 }; // 9 + 4 + 2 points
    expect(() => newLife(lifeInput({ willOfD: true, allocation: alloc }), INITIAL_META)).not.toThrow();
    const over = { ...alloc, endurance: 3 };
    expect(() => newLife(lifeInput({ willOfD: true, allocation: over }), INITIAL_META)).toThrow(/Too many/);
  });

  it('rejects combinations it makes unaffordable', () => {
    // Ohara (15) + the Will (5) uses the whole base pool: nothing left for stats or a fruit.
    expect(pointsForStats(INITIAL_META, { birthplace: 'ohara', willOfD: true })).toBe(0);
    expect(() => newLife(lifeInput({ birthplace: 'ohara', willOfD: true, devilFruit: 'bari_bari' }), INITIAL_META)).toThrow(/Will of D/);
  });

  it('refuses Celestial Dragons', () => {
    expect(() => newLife(lifeInput({ birthplace: 'mary_geoise', willOfD: true }), RICH)).toThrow(/Celestial Dragon/);
    expect(() => newLife(lifeInput({ birthplace: 'mary_geoise' }), RICH)).not.toThrow();
  });

  it('works for every other birthplace × race combination', () => {
    for (const b of BIRTHPLACES) {
      for (const race of compatibleRaces(b.id)) {
        if (willOfDConflict(race)) continue;
        const s = newLife(lifeInput({ birthplace: b.id, race, willOfD: true }), RICH);
        expect(s.character.willOfD, `${b.id}/${race}`).toBe(true);
        expect(s.character.stats.willpower).toBeGreaterThanOrEqual(BASE_STAT);
      }
    }
  });

  it('plays a whole life without soft-locking', () => {
    const s = playLife(fixtureContent([]), 7, 150, { willOfD: true });
    expect(s.character.alive).toBe(false);
  });
});

describe('willOfD condition', () => {
  const d = freshLife({ willOfD: true });
  const plain = freshLife();

  it('filters on the Will', () => {
    expect(checkConditions(d, { willOfD: true })).toBe(true);
    expect(checkConditions(plain, { willOfD: true })).toBe(false);
    expect(checkConditions(d, { willOfD: false })).toBe(false);
    expect(checkConditions(plain, { willOfD: false })).toBe(true);
    expect(checkConditions(plain, {})).toBe(true);
  });

  it('is accepted in event YAML', () => {
    const content = fixtureContent([
      { id: 'd_only', title: 'Stirring', text: 'Something stirs.', conditions: { willOfD: true } },
    ]);
    expect(content.eventsById.get('d_only')?.conditions?.willOfD).toBe(true);
  });
});

describe('save migration v4 → v5', () => {
  const v4 = (): GameState => {
    const { willOfD: _drop, ...character } = freshV9().character;
    return { ...freshV9(), version: 4, character } as unknown as GameState;
  };

  it('adds willOfD: false to older lives', () => {
    const g = migrateGame(v4())!;
    expect(g.version).toBe(SAVE_VERSION);
    expect(g.character.willOfD).toBe(false);
    expect(() => migratePersisted({ game: v4(), meta: INITIAL_META })).not.toThrow();
  });

  it('rejects a current save missing the field', () => {
    const { willOfD: _drop, ...character } = freshLife().character;
    const json = JSON.stringify({
      format: 'one-piece-life-save',
      version: SAVE_VERSION,
      game: { ...freshLife(), character },
      meta: INITIAL_META,
    });
    expect(() => importSave(json)).toThrow(/damaged/);
  });
});
