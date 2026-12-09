import { describe, expect, it } from 'vitest';
import { DEFAULT_PAST_LIFE, PAST_LIVES } from '../content/pastLives';
import { effectsSchema } from '../content/schema';
import { checkConditions } from '../engine/conditions';
import { newLife, pointsForStats, SAVE_VERSION } from '../engine/life';
import { INITIAL_META } from '../engine/meta';
import { migrateGame } from '../engine/save';
import { GENDERS, type GameState } from '../engine/types';
import { fixtureContent, freshLife, freshV9, lifeInput } from './fixtures';

const STAT_NAMES = ['Strength', 'Agility', 'Endurance', 'Intellect', 'Charisma', 'Willpower'];

function statsInText(lines: string[]): Record<string, number> {
  const out: Record<string, number> = {};
  const re = new RegExp(`([+-])(\\d+) (${STAT_NAMES.join('|')})`, 'g');
  for (const m of lines.join(' | ').matchAll(re)) out[m[3]!.toLowerCase()] = (m[1] === '-' ? -1 : 1) * Number(m[2]);
  return out;
}

describe('past life data', () => {
  it('has the Lilith’s Throne backgrounds (maid and butler merged, no tourist)', () => {
    expect(PAST_LIVES.map((p) => p.id)).toEqual([
      'unemployed',
      'office_worker',
      'student',
      'musician',
      'teacher',
      'writer',
      'chef',
      'construction_worker',
      'soldier',
      'athlete',
      'aristocrat',
      'maid_butler',
    ]);
    expect(PAST_LIVES.some((p) => p.id === DEFAULT_PAST_LIFE)).toBe(true);
  });

  for (const p of PAST_LIVES) {
    it(`${p.name}: valid effects that match the card, and its own flag`, () => {
      expect(effectsSchema.safeParse(p.effects).success).toBe(true);
      expect(statsInText(p.advantages)).toEqual(p.effects.stats ?? {});
      expect(p.effects.flags?.[`past_life_${p.id}`]).toBe(true);
    });
  }

  it('every past life is worth about the same: one stat point or one creation point', () => {
    for (const p of PAST_LIVES) {
      const total = Object.values(p.effects.stats ?? {}).reduce((a, b) => a + b, 0);
      expect(total + (p.bonusPoints ?? 0), p.id).toBe(1);
    }
  });
});

describe('creating a character', () => {
  it('defaults to an office worker', () => {
    const s = newLife({ ...lifeInput(), pastLife: undefined }, INITIAL_META);
    expect(s.character.pastLife).toBe('office_worker');
    expect(s.character.flags.past_life_office_worker).toBe(true);
  });

  it('applies the past life', () => {
    const base = freshLife({ pastLife: 'unemployed' }).character;
    const s = freshLife({ pastLife: 'soldier' }).character;
    expect(s.pastLife).toBe('soldier');
    expect(s.stats.strength).toBe(base.stats.strength + 1);
  });

  it('unemployed gets an extra creation point', () => {
    expect(pointsForStats(INITIAL_META, { birthplace: 'loguetown', pastLife: 'unemployed' })).toBe(21);
    expect(pointsForStats(INITIAL_META, { birthplace: 'loguetown', pastLife: 'chef' })).toBe(20);
    // Ohara costs 15: a chef has 5 points left, the unemployed 6.
    const one = { strength: 1, agility: 0, endurance: 0, intellect: 5, charisma: 0, willpower: 0 };
    expect(() => freshLife({ birthplace: 'ohara', pastLife: 'unemployed', allocation: one })).not.toThrow();
    expect(() => freshLife({ birthplace: 'ohara', pastLife: 'chef', allocation: one })).toThrow(/Too many/);
  });

  it('tells you who you were, that you remember everything, and that you are alone', () => {
    const text = freshLife({ pastLife: 'chef' }).log[1]!.text;
    expect(text).toContain('you were a chef');
    expect(text).toContain('whole story');
    expect(text).toContain('no family');
  });

  it('maid or butler depends on gender', () => {
    const role = (gender: (typeof GENDERS)[number]) => freshLife({ pastLife: 'maid_butler', gender }).log[1]!.text;
    expect(role('female')).toContain('you were a maid');
    expect(role('male')).toContain('you were a butler');
    expect(role('nonbinary')).toContain('you were a housekeeper');
  });

  it('rejects unknown ids', () => {
    expect(() => freshLife({ pastLife: 'pirate_king' })).toThrow(/Unknown past life/);
  });

  it('every past life works with every gender', () => {
    for (const p of PAST_LIVES) for (const gender of GENDERS) expect(freshLife({ pastLife: p.id, gender }).character.pastLife).toBe(p.id);
  });
});

describe('conditions', () => {
  it('pastLife', () => {
    const s = freshLife({ pastLife: 'construction_worker' });
    expect(checkConditions(s, { pastLife: ['construction_worker', 'chef'] })).toBe(true);
    expect(checkConditions(s, { pastLife: ['soldier'] })).toBe(false);
  });

  it('content is validated', () => {
    const ev = (conditions: object) => ({ id: 'e', title: 't', text: 't', conditions });
    expect(() => fixtureContent([ev({ pastLife: ['astronaut'] })])).toThrow(/Unknown past life/);
    expect(() => fixtureContent([ev({ remembers: 'wano' })])).toThrow(); // memory was removed
    expect(() => fixtureContent([ev({ pastLife: ['aristocrat'] })])).not.toThrow();
  });
});

describe('save migration v7 → v8', () => {
  it('older characters become office workers', () => {
    const { pastLife: _p, ...character } = freshV9().character;
    const v7 = { ...freshV9(), version: 7, character } as unknown as GameState;
    const g = migrateGame(v7)!;
    expect(g.version).toBe(SAVE_VERSION);
    expect(g.character.pastLife).toBe('office_worker');
    expect(g.character.stats.willpower).toBe(character.stats.willpower + 1);
  });
});
