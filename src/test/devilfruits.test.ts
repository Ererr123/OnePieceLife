import { produce } from 'immer';
import { describe, expect, it } from 'vitest';
import { BIRTHPLACES } from '../content/birthplaces';
import { compatibleRaces } from '../content/compatibility';
import { DEVIL_FRUITS, FRUIT_TYPES, FRUIT_VALUES, fruitName, fruitValue, getDevilFruit } from '../content/devilFruits';
import { effectsSchema } from '../content/schema';
import { checkConditions } from '../engine/conditions';
import { applyEffects, describeEffects } from '../engine/effects';
import { BASE_CREATION_POINTS, eatHeldFruit, newLife, pointsForStats, sellFruit } from '../engine/life';
import { migrateGame } from '../engine/save';
import { INITIAL_META, newAchievements } from '../engine/meta';
import { naturalLimit } from '../engine/stats';
import { STAT_KEYS, type GameState } from '../engine/types';
import { EMPTY_CONTENT, fixtureContent, freshLife, freshV9, lifeInput, playLife } from './fixtures';

const RICH = { ...INITIAL_META, totalPrestigeEarned: 1000 };
const STAT_NAMES = ['Strength', 'Agility', 'Endurance', 'Intellect', 'Charisma', 'Willpower'];

/** "+2 Endurance, +1 Strength" → { endurance: 2, strength: 1 } */
function statsInText(lines: string[]): Record<string, number> {
  const out: Record<string, number> = {};
  const re = new RegExp(`([+-])(\\d+) (${STAT_NAMES.join('|')})`, 'g');
  for (const m of lines.join(' | ').matchAll(re)) {
    out[m[3]!.toLowerCase()] = (m[1] === '-' ? -1 : 1) * Number(m[2]);
  }
  return out;
}

describe('devil fruit data', () => {
  it('has six fruits, one of each type', () => {
    expect(DEVIL_FRUITS).toHaveLength(6);
    expect(DEVIL_FRUITS.map((f) => f.type).sort()).toEqual([...FRUIT_TYPES].sort());
    expect(new Set(DEVIL_FRUITS.map((f) => f.id)).size).toBe(6);
  });

  it('mixes canon and original fruits', () => {
    expect(DEVIL_FRUITS.some((f) => f.canonUser)).toBe(true);
    expect(DEVIL_FRUITS.some((f) => !f.canonUser)).toBe(true);
  });

  it('rarer types cost more', () => {
    const cost = (t: string) => DEVIL_FRUITS.find((f) => f.type === t)!.cost;
    expect(cost('mythical_zoan')).toBeGreaterThan(cost('logia'));
    expect(cost('logia')).toBeGreaterThan(cost('paramecia'));
    expect(cost('ancient_zoan')).toBeGreaterThan(cost('zoan'));
    expect(cost('special_paramecia')).toBeGreaterThan(cost('paramecia'));
  });

  for (const f of DEVIL_FRUITS) {
    it(`${f.name}: valid effects that match the card text`, () => {
      expect(effectsSchema.safeParse(f.effects).success).toBe(true);
      expect(statsInText([...f.advantages, ...f.drawbacks])).toEqual(f.effects.stats ?? {});
      for (const [k, bonus] of Object.entries(f.capBonus ?? {})) {
        const label = STAT_NAMES[STAT_KEYS.indexOf(k as never)]!;
        expect(f.advantages.join(' ')).toContain(`${label} natural limit ${20 + bonus}`);
      }
    });
  }

  it('unknown ids throw; fruitName falls back gracefully', () => {
    expect(() => getDevilFruit('gomu_gomu')).toThrow(/Unknown devil fruit/);
    expect(fruitName('bari_bari')).toBe('Bari Bari no Mi');
    expect(fruitName('legacy fruit')).toBe('legacy fruit');
    expect(fruitName(null)).toBe('None');
  });
});

describe('starting with a fruit', () => {
  it('costs creation points', () => {
    for (const f of DEVIL_FRUITS) {
      expect(pointsForStats(INITIAL_META, { birthplace: 'loguetown', race: 'human', devilFruit: f.id })).toBe(BASE_CREATION_POINTS - f.cost);
    }
  });

  it('gives the fruit, its powers and the curse', () => {
    const plain = freshLife().character;
    const s = freshLife({ devilFruit: 'titanoboa' }).character;
    expect(s.devilFruit).toBe('titanoboa');
    expect(s.stats.strength).toBe(plain.stats.strength + 2);
    expect(s.stats.agility).toBe(plain.stats.agility - 1);
    expect(s.flags).toMatchObject({
      ancient_zoan_durability: true,
      cold_blooded: true,
      cannot_swim: true,
      seastone_weakness: true,
      fruit_from_creation: true,
    });
  });

  it('tells the story of eating it, and whose story you stole', () => {
    const log = freshLife({ devilFruit: 'bari_bari' }).log.map((l) => l.text).join('\n');
    expect(log).toContain('Bari Bari no Mi');
    expect(log).toContain('Bartolomeo ate this fruit. Not anymore.');
    const original = freshLife({ devilFruit: 'un_un' }).log.map((l) => l.text).join('\n');
    expect(original).toContain('Un Un no Mi');
    expect(original).not.toContain('Not anymore');
  });

  it('no fruit by default', () => {
    expect(freshLife().character.devilFruit).toBeNull();
    expect(freshLife({ devilFruit: null }).character.devilFruit).toBeNull();
  });

  it('rejects unknown fruits and unaffordable combinations', () => {
    expect(() => freshLife({ devilFruit: 'gomu_gomu' })).toThrow(/Unknown devil fruit/);
    // 20 points: Ohara (15) + the Will of D. (5) + a Mythical Zoan (12) is far too much.
    const greedy = { birthplace: 'ohara', willOfD: true, devilFruit: 'kyubi' };
    expect(() => freshLife(greedy)).toThrow(/Not enough points.*Will of D.*Kyubi/);
    expect(() => newLife(lifeInput(greedy), RICH)).not.toThrow();
    // ...but the Will plus a Mythical Zoan fits a first life, with 3 points to spare.
    expect(pointsForStats(INITIAL_META, { birthplace: 'loguetown', willOfD: true, devilFruit: 'kyubi' })).toBe(3);
  });

  it('counts against the stat budget', () => {
    const budget = pointsForStats(INITIAL_META, { birthplace: 'loguetown', race: 'human', devilFruit: 'bari_bari' });
    expect(budget).toBe(15);
    const ok = { strength: 7, agility: 4, endurance: 2, intellect: 0, charisma: 0, willpower: 0 }; // 9 + 4 + 2
    expect(() => freshLife({ devilFruit: 'bari_bari', allocation: ok })).not.toThrow();
    expect(() => freshLife({ devilFruit: 'bari_bari', allocation: { ...ok, endurance: 3 } })).toThrow(/Too many/);
  });

  it('Zoan fruits raise natural limits', () => {
    expect(naturalLimit(freshLife({ devilFruit: 'box_jellyfish' }).character, 'endurance')).toBe(22);
    expect(naturalLimit(freshLife({ devilFruit: 'titanoboa' }).character, 'strength')).toBe(24);
    expect(naturalLimit(freshLife({ devilFruit: 'bari_bari' }).character, 'endurance')).toBe(20);
  });

  it('the Luck fruit gives advantage on Charisma checks', () => {
    expect(freshLife({ devilFruit: 'un_un' }).character.flags.advantage_charisma).toBe(true);
  });

  it('works with every affordable birthplace, race and fruit (at the prestige cap)', () => {
    // Even maxed prestige can't buy everything: Ohara + Lunarian + a Mythical Zoan is 39 of 35.
    expect(pointsForStats(RICH, { birthplace: 'ohara', race: 'lunarian', devilFruit: 'kyubi' })).toBeLessThan(0);
    for (const b of BIRTHPLACES) {
      for (const race of compatibleRaces(b.id)) {
        for (const f of DEVIL_FRUITS) {
          if (pointsForStats(RICH, { birthplace: b.id, race, devilFruit: f.id }) < 0) continue;
          const s = newLife(lifeInput({ birthplace: b.id, race, devilFruit: f.id }), RICH);
          expect(s.character.devilFruit, `${b.id}/${race}/${f.id}`).toBe(f.id);
        }
      }
    }
  });

  it('plays whole lives with a fruit without soft-locking', () => {
    for (const f of DEVIL_FRUITS) {
      expect(playLife(EMPTY_CONTENT, 11, 150, { devilFruit: f.id }).character.alive).toBe(false);
    }
  });
});

describe('fruits from events', () => {
  it('eating one in play applies its powers and unlocks the achievement', () => {
    const before = freshLife();
    const s = produce(before, (d) => applyEffects(d, { devilFruit: 'pasa_pasa' }));
    expect(s.character.flags).toMatchObject({ can_fly: true, paper_body: true, cannot_swim: true });
    expect(s.character.stats.agility).toBe(before.character.stats.agility + 1);
    expect(newAchievements(s, INITIAL_META)).toContain('fruit');
  });

  it('a fruit bought at creation does not unlock the achievement', () => {
    expect(newAchievements(freshLife({ devilFruit: 'box_jellyfish' }), INITIAL_META)).not.toContain('fruit');
  });

  it('a second fruit is carried, not eaten', () => {
    const s = produce(freshLife({ devilFruit: 'bari_bari' }), (d) => applyEffects(d, { devilFruit: 'pasa_pasa' }));
    expect(s.character.devilFruit).toBe('bari_bari');
    expect(s.character.heldFruits).toEqual(['pasa_pasa']);
    expect(s.character.flags.paper_body).toBeUndefined();
  });

  it('the log names the fruit', () => {
    expect(describeEffects({ devilFruit: 'kyubi' })).toBe('got the Inu Inu no Mi, Model: Kyubi no Kitsune');
  });
});

describe('fruit conditions', () => {
  const logia = freshLife({ devilFruit: 'pasa_pasa' });
  const none = freshLife();

  it('filters by fruit and by fruit type', () => {
    expect(checkConditions(logia, { devilFruit: ['pasa_pasa'] })).toBe(true);
    expect(checkConditions(logia, { devilFruit: ['bari_bari'] })).toBe(false);
    expect(checkConditions(none, { devilFruit: ['pasa_pasa'] })).toBe(false);
    expect(checkConditions(logia, { fruitType: ['logia'] })).toBe(true);
    expect(checkConditions(logia, { fruitType: ['zoan', 'ancient_zoan', 'mythical_zoan'] })).toBe(false);
    expect(checkConditions(none, { fruitType: ['logia'] })).toBe(false);
  });

  it('content with unknown fruit ids is rejected', () => {
    const ev = (extra: object) => ({ id: 'e', title: 't', text: 't', ...extra });
    expect(() => fixtureContent([ev({ effects: { devilFruit: 'gomu_gomu' } })])).toThrow(/Unknown devil fruit/);
    expect(() => fixtureContent([ev({ effects: { holdFruit: 'gomu_gomu' } })])).toThrow(/Unknown devil fruit/);
    expect(() => fixtureContent([ev({ conditions: { devilFruit: ['gomu_gomu'] } })])).toThrow(/Unknown devil fruit/);
    expect(() =>
      fixtureContent([ev({ choices: [{ text: 'c', result: { text: 'r', effects: { devilFruit: 'nope' } } }] })]),
    ).toThrow(/Unknown devil fruit/);
    expect(() => fixtureContent([ev({ conditions: { fruitType: ['smile'] } })])).toThrow();
    expect(() => fixtureContent([ev({ effects: { devilFruit: 'kyubi' }, conditions: { fruitType: ['logia'] } })])).not.toThrow();
  });
});

describe('carried fruits', () => {
  const carrying = (fruit: string | null, ...held: string[]) =>
    produce(freshLife(fruit ? { devilFruit: fruit } : {}), (d) => {
      for (const id of held) applyEffects(d, { holdFruit: id });
    });

  it('holdFruit carries a fruit even with no fruit eaten', () => {
    const s = carrying(null, 'kyubi');
    expect(s.character.devilFruit).toBeNull();
    expect(s.character.heldFruits).toEqual(['kyubi']);
    expect(checkConditions(s, { holdsFruit: true })).toBe(true);
    expect(checkConditions(freshLife(), { holdsFruit: true })).toBe(false);
  });

  it('prices rise with rarity', () => {
    expect(fruitValue('kyubi')).toBe(FRUIT_VALUES.mythical_zoan);
    expect(fruitValue('pasa_pasa')).toBeGreaterThan(fruitValue('bari_bari'));
    expect(fruitValue('unknown')).toBe(FRUIT_VALUES.paramecia);
    for (const f of DEVIL_FRUITS) expect(fruitValue(f.id)).toBeGreaterThanOrEqual(100_000_000);
  });

  it('selling removes the fruit and pays out', () => {
    const s = carrying('bari_bari', 'titanoboa', 'kyubi');
    const sold = sellFruit(s, 1);
    expect(sold.character.heldFruits).toEqual(['titanoboa']);
    expect(sold.character.berries).toBe(s.character.berries + FRUIT_VALUES.mythical_zoan);
    expect(sold.log.at(-1)!.text).toMatch(/black-market/);
    expect(sellFruit(s, 5)).toBe(s);
  });

  it('eating a carried fruit works when you have none', () => {
    const s = eatHeldFruit(carrying(null, 'box_jellyfish'), 0);
    expect(s.character.devilFruit).toBe('box_jellyfish');
    expect(s.character.heldFruits).toEqual([]);
    expect(s.character.flags.venom_sting).toBe(true);
    expect(s.character.alive).toBe(true);
    expect(newAchievements(s, INITIAL_META)).toContain('fruit');
  });

  it('eating a second fruit kills you', () => {
    const s = eatHeldFruit(carrying('bari_bari', 'pasa_pasa'), 0);
    expect(s.character.alive).toBe(false);
    expect(s.character.causeOfDeath).toMatch(/second Devil Fruit/);
    expect(s.character.devilFruit).toBe('bari_bari');
  });

  it('events can give a carried fruit away', () => {
    const s = produce(carrying(null, 'kyubi', 'titanoboa'), (d) => applyEffects(d, { giveAwayFruit: true }));
    expect(s.character.heldFruits).toEqual(['titanoboa']);
    const empty = produce(freshLife(), (d) => applyEffects(d, { giveAwayFruit: true }));
    expect(empty.character.heldFruits).toEqual([]);
  });

  it('nothing happens while dead or mid-event', () => {
    const s = carrying(null, 'kyubi');
    const busy = { ...s, pendingEvent: { eventId: 'x' } };
    expect(sellFruit(busy, 0)).toBe(busy);
    expect(eatHeldFruit(busy, 0)).toBe(busy);
  });

  it('older saves get an empty bag', () => {
    const { heldFruits: _h, ...character } = freshV9().character;
    const g = migrateGame({ ...freshV9(), version: 6, character } as unknown as GameState)!;
    expect(g.character.heldFruits).toEqual([]);
  });
});
