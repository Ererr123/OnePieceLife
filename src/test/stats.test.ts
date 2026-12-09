import { produce } from 'immer';
import { describe, expect, it } from 'vitest';
import { applyEffects } from '../engine/effects';
import { advance, checkChance, newLife, SAVE_VERSION, setAction, spendAsi } from '../engine/life';
import { INITIAL_META } from '../engine/meta';
import { Rng } from '../engine/rng';
import { migrateGame } from '../engine/save';
import {
  addTraining,
  allocationCost,
  ASI_LEVELS,
  BASE_STAT,
  formatModifier,
  HUMAN_CAP,
  levelForXp,
  modifier,
  nextPointCost,
  pointBuyCost,
  rollChance,
  STAT_MAX,
  STARTING_MAX,
  LIMIT_BREAK_SCALE,
  trainingWall,
  naturalLimit,
  trainingThreshold,
  TRAINING_SCALE,
  XP_TABLE,
} from '../engine/stats';
import { availableActivities } from '../engine/activities';
import { STAT_KEYS, type GameState, type StatKey, type Stats } from '../engine/types';
import { EMPTY_CONTENT, fixtureContent, freshLife, freshV9, lifeInput, playMonth } from './fixtures';

const alloc = (over: Partial<Stats> = {}): Stats => ({ ...Object.fromEntries(STAT_KEYS.map((k) => [k, 0])), ...over }) as Stats;

describe('ability scores', () => {
  it('uses 5e modifiers', () => {
    const table: [number, number][] = [[1, -5], [8, -1], [9, -1], [10, 0], [11, 0], [12, 1], [15, 2], [20, 5], [30, 10]];
    for (const [score, mod] of table) expect(modifier(score), String(score)).toBe(mod);
    expect(formatModifier(14)).toBe('+2');
    expect(formatModifier(7)).toBe('−2');
  });

  it('uses 5e point-buy costs', () => {
    expect([8, 9, 10, 11, 12, 13, 14, 15].map(pointBuyCost)).toEqual([0, 1, 2, 3, 4, 5, 7, 9]);
    expect(nextPointCost(5)).toBe(2); // 13 → 14
    expect(nextPointCost(7)).toBeNull(); // 15 is the creation max
    expect(allocationCost(alloc({ strength: 7, agility: 3 }))).toBe(12);
  });

  it('starts every score at the base plus allocation', () => {
    const s = freshLife({ allocation: alloc({ strength: 7 }) }).character;
    expect(s.stats.strength).toBe(BASE_STAT + 7);
    expect(s.stats.agility).toBe(BASE_STAT);
    expect(s.training).toEqual(alloc());
    expect(s.xp).toBe(0);
    expect(s.asiPoints).toBe(0);
  });

  it('rejects scores above 15 and fractional allocations', () => {
    expect(() => freshLife({ allocation: alloc({ strength: 8 }) })).toThrow(/up to 15/);
    expect(() => freshLife({ allocation: alloc({ strength: 1.5 }) })).toThrow();
  });

  it('two 15s and a 10 fit the base pool at a 0-cost birthplace', () => {
    expect(() => freshLife({ allocation: alloc({ strength: 7, agility: 7, endurance: 2 }) })).not.toThrow();
    expect(() => freshLife({ allocation: alloc({ strength: 7, agility: 7, endurance: 3 }) })).toThrow(/Too many/);
  });

  it('no score starts above 17, however the bonuses stack', () => {
    const rich = { ...INITIAL_META, totalPrestigeEarned: 1000 };
    // Buccaneer (+3) + Titanoboa (+2) + Soldier (+1) + Wano (+2) on a bought 15 would be 23.
    const s = newLife(
      lifeInput({ birthplace: 'wano', race: 'buccaneer', devilFruit: 'titanoboa', pastLife: 'soldier', allocation: alloc({ strength: 7 }) }),
      rich,
    ).character;
    expect(s.stats.strength).toBe(STARTING_MAX);
    // Training and events still go past it.
    const later = produce(freshLife(), (d) => applyEffects(d, { stats: { strength: 15 } }));
    expect(later.character.stats.strength).toBeGreaterThan(STARTING_MAX);
  });

  it('effects clamp to 1–30', () => {
    const s = produce(freshLife(), (d) => applyEffects(d, { stats: { strength: 99, agility: -99 } }));
    expect(s.character.stats.strength).toBe(STAT_MAX);
    expect(s.character.stats.agility).toBe(1);
  });
});

describe('natural limits', () => {
  it('humans have a natural limit of 20', () => {
    const ch = freshLife().character;
    for (const k of STAT_KEYS) expect(naturalLimit(ch, k)).toBe(HUMAN_CAP);
  });

  it('strong races and the Will of D. raise specific limits', () => {
    const giant = freshLife({ birthplace: 'elbaf', race: 'giant' }).character;
    expect(naturalLimit(giant, 'strength')).toBe(24);
    expect(naturalLimit(giant, 'endurance')).toBe(22);
    expect(naturalLimit(giant, 'agility')).toBe(20);
    const lunarian = newLife(lifeInput({ race: 'lunarian' }), { ...INITIAL_META, totalPrestigeEarned: 100 }).character;
    expect(naturalLimit(lunarian, 'endurance')).toBe(24);
    const d = freshLife({ willOfD: true }).character;
    expect(naturalLimit(d, 'willpower')).toBe(22);
  });

  it('every limit stays within 20–30', () => {
    for (const race of ['giant', 'oni', 'buccaneer', 'lunarian', 'mink', 'dwarf'] as const) {
      const ch = { ...freshLife().character, race, raceVariant: null, willOfD: true };
      for (const k of STAT_KEYS) {
        expect(naturalLimit(ch, k)).toBeGreaterThanOrEqual(HUMAN_CAP);
        expect(naturalLimit(ch, k)).toBeLessThanOrEqual(STAT_MAX);
      }
    }
  });

  it('progress carries over and higher scores need more of it', () => {
    expect(trainingThreshold(8)).toBe(8 * TRAINING_SCALE);
    expect(trainingThreshold(19)).toBe(19 * TRAINING_SCALE);
    expect(trainingThreshold(20)).toBe(20 * LIMIT_BREAK_SCALE); // past the limit
    expect(trainingThreshold(20, 24)).toBe(20 * TRAINING_SCALE); // a giant's strength
    const s = produce(freshLife(), (d) => {
      expect(addTraining(d.character, 'strength', (8 + 9) * TRAINING_SCALE + 3)).toBe(2);
    });
    expect(s.character.stats.strength).toBe(10);
    expect(s.character.training.strength).toBe(3);
  });

  it('training past the natural limit is much slower and stops at the wall (limit + 5)', () => {
    const month = (x: GameState) => playMonth(x, EMPTY_CONTENT, 'train_strength', 'rest');
    let s = produce(freshLife(), (d) => {
      d.character.stats.strength = 20;
      d.character.training.strength = trainingThreshold(20) - 1;
      d.character.age = 20;
    });
    s = month(s);
    expect(s.character.stats.strength).toBe(21);
    expect(s.log.some((l) => /past your natural limits/.test(l.text))).toBe(true);
    s = produce(s, (d) => {
      d.character.stats.strength = 24;
      d.character.training.strength = trainingThreshold(24) - 1;
    });
    s = month(s);
    expect(s.character.stats.strength).toBe(25);
    expect(s.log.some((l) => /as far as training alone can take it/.test(l.text))).toBe(true);
    s = month(s);
    expect(s.character.stats.strength).toBe(25);
    expect(s.character.training.strength).toBe(0); // nothing more to gain
  });

  it('the wall moves with the natural limit, never past 30', () => {
    const human = freshLife().character;
    expect(trainingWall(human, 'strength')).toBe(25);
    const giant = { ...human, race: 'giant' as const, raceVariant: null };
    expect(trainingWall(giant, 'strength')).toBe(Math.min(STAT_MAX, naturalLimit(giant, 'strength') + 5));
    expect(trainingWall({ ...human, race: 'lunarian' as const, raceVariant: null }, 'endurance')).toBe(29);
    for (const race of ['giant', 'oni', 'buccaneer', 'lunarian'] as const) {
      const ch = { ...human, race, raceVariant: null, willOfD: true };
      for (const k of STAT_KEYS) expect(trainingWall(ch, k)).toBeLessThanOrEqual(STAT_MAX);
    }
  });

  it('events still go past the wall', () => {
    const s = produce(freshLife(), (d) => {
      d.character.stats.strength = 25;
      applyEffects(d, { stats: { strength: 3 } });
    });
    expect(s.character.stats.strength).toBe(28);
  });
});

describe('levels and ASIs', () => {
  it('follows the XP table', () => {
    expect(levelForXp(0)).toBe(1);
    expect(levelForXp(XP_TABLE[1]! - 1)).toBe(1);
    expect(levelForXp(XP_TABLE[1]!)).toBe(2);
    expect(levelForXp(1e9)).toBe(20);
  });

  it('slots and birthdays grant XP', () => {
    let s = playMonth(freshLife(), EMPTY_CONTENT, 'train_strength', 'rest');
    expect(s.character.xp).toBe(3); // training teaches more (2) than resting (1)
    for (let i = 0; i < 11; i++) s = playMonth(s, EMPTY_CONTENT, 'train_strength', 'rest');
    expect(s.character.xp).toBe(12 * 3 + 15); // and each birthday adds 15
  });

  it('event XP levels you up and grants ASI points at levels 4, 8, 12, 16, 19', () => {
    expect([...ASI_LEVELS]).toEqual([4, 8, 12, 16, 19]);
    const s = produce(freshLife(), (d) => applyEffects(d, { xp: XP_TABLE[7]! })); // level 8
    expect(levelForXp(s.character.xp)).toBe(8);
    expect(s.character.asiPoints).toBe(4);
    expect(s.log.filter((l) => l.text.startsWith('You reached level')).length).toBe(7);
  });

  it('ASI points raise a score by one, past the natural limit, up to the training wall', () => {
    let s = produce(freshLife(), (d) => {
      d.character.asiPoints = 2;
      d.character.stats.strength = 24;
    });
    s = spendAsi(s, 'strength');
    expect(s.character.stats.strength).toBe(25);
    expect(s.character.asiPoints).toBe(1);
    expect(spendAsi(s, 'strength')).toBe(s); // at the wall
    s = spendAsi(s, 'agility');
    expect(s.character.asiPoints).toBe(0);
    expect(spendAsi(s, 'agility')).toBe(s); // none left
  });

  it('ASI points can’t be spent while an event is waiting for a choice', () => {
    const s = produce(freshLife(), (d) => {
      d.character.asiPoints = 1;
      d.pendingEvent = { eventId: 'anything' };
    });
    expect(spendAsi(s, 'strength')).toBe(s);
  });
});

describe('checks', () => {
  it('d20 + modifier vs DC, with natural 1s and 20s', () => {
    expect(rollChance(10, 11)).toBeCloseTo(0.5); // need 11+
    expect(rollChance(20, 15)).toBeCloseTo(0.55); // +5: need 10+
    expect(rollChance(30, 5)).toBeCloseTo(0.95); // natural 1 still fails
    expect(rollChance(1, 30)).toBeCloseTo(0.05); // natural 20 still succeeds
  });

  it('advantage and disadvantage roll twice; both cancel', () => {
    expect(rollChance(10, 11, { advantage: true })).toBeCloseTo(0.75);
    expect(rollChance(10, 11, { disadvantage: true })).toBeCloseTo(0.25);
    expect(rollChance(10, 11, { advantage: true, disadvantage: true })).toBeCloseTo(0.5);
  });

  const check = (stat: StatKey, extra = {}) => ({
    stat,
    dc: 11,
    success: { text: 's' },
    failure: { text: 'f' },
    ...extra,
  });

  it('the Will of D. gives advantage on Willpower checks', () => {
    const plain = produce(freshLife(), (d) => void (d.character.stats.willpower = 10));
    const d = produce(freshLife({ willOfD: true }), (x) => void (x.character.stats.willpower = 10));
    expect(checkChance(plain, check('willpower'))).toBeCloseTo(0.5);
    expect(checkChance(d, check('willpower'))).toBeCloseTo(0.75);
    expect(checkChance(d, check('strength'))).toBeCloseTo(rollChance(d.character.stats.strength, 11));
  });

  it('checks can grant advantage or disadvantage by condition', () => {
    const s = produce(freshLife(), (d) => void (d.character.stats.agility = 10));
    expect(checkChance(s, check('agility', { advantage: { region: 'east_blue' } }))).toBeCloseTo(0.75);
    expect(checkChance(s, check('agility', { disadvantage: { region: 'east_blue' } }))).toBeCloseTo(0.25);
    expect(checkChance(s, check('agility', { advantage: { region: 'new_world' } }))).toBeCloseTo(0.5);
  });

  it('check conditions validate in YAML', () => {
    const content = fixtureContent([
      {
        id: 'climb',
        title: 'Climb',
        text: 'A cliff.',
        choices: [{ text: 'Climb', check: check('agility', { dc: 15, advantage: { race: ['mink'] } }) }],
      },
    ]);
    expect(content.eventsById.get('climb')!.choices![0]!.check!.dc).toBe(15);
    expect(() =>
      fixtureContent([{ id: 'x', title: 't', text: 't', choices: [{ text: 'c', check: { ...check('agility'), difficulty: 3 } }] }]),
    ).toThrow();
  });
});

/*
 * The player is the protagonist: by canon start a dedicated trainer should
 * already outclass the human peak, before story events, Haki or devil fruits
 * add more on top.
 */
describe('pacing (steady play, no story events)', () => {
  /**
   * Plays to `age` training for the first two weeks of each month and living
   * a little for the second: training only `focus`, or a different score each
   * month, or two random actions every six months.
   */
  function playTo(age: number, mode: StatKey | 'spread' | 'random', seed = 3): GameState {
    let s = freshLife({ seed, allocation: alloc({ strength: 7, agility: 4, endurance: 2 }) });
    const bot = new Rng(seed);
    let i = 0;
    while (s.character.age < age) {
      if (mode === 'random') {
        const options = availableActivities(s.character);
        const pick = () => options[bot.int(0, options.length - 1)]!.id;
        const [first, second] = [pick(), pick()];
        for (let m = 0; m < 6 && s.character.alive; m++) s = playMonth(s, EMPTY_CONTENT, first, second);
      } else {
        const stat = mode === 'spread' ? STAT_KEYS[i++ % 6]! : mode;
        s = playMonth(s, EMPTY_CONTENT, `train_${stat}`, 'live');
      }
      if (!s.character.alive) throw new Error('died before ' + age);
    }
    return s;
  }

  it('a trainer is level 6 with an ASI by canon start at 22', () => {
    const s = playTo(22, 'strength');
    expect(levelForXp(s.character.xp)).toBe(6);
    expect(s.character.asiPoints).toBe(2);
    for (const seed of [1, 2, 3]) expect(levelForXp(playTo(22, 'random', seed).character.xp)).toBeGreaterThanOrEqual(5);
  });

  it('a focused trainer is strong young, passes the human peak and climbs slowly to the wall', () => {
    expect(playTo(12, 'strength').character.stats.strength).toBeGreaterThanOrEqual(19);
    expect(playTo(15, 'strength').character.stats.strength).toBeGreaterThanOrEqual(HUMAN_CAP);
    const at22 = playTo(22, 'strength').character.stats.strength;
    expect(at22).toBeGreaterThan(HUMAN_CAP);
    // Momentum and the inspired bonus (docs/design/15-growth.md) make steady training pay.
    expect(at22).toBeLessThanOrEqual(24);
    const at45 = playTo(45, 'strength').character.stats.strength;
    expect(at45).toBe(25); // the wall: 26–30 need more than training
  });

  it('even an untrained score reaches the human peak by 18 with focus', () => {
    let s = freshLife({ allocation: alloc() });
    while (s.character.age < 18) s = playMonth(s, EMPTY_CONTENT, 'train_agility', 'live');
    expect(s.character.stats.agility).toBeGreaterThanOrEqual(19);
  });

  it('two training slots a month and every ASI still stop at the wall', () => {
    let s = setAction(freshLife({ allocation: alloc({ strength: 7 }) }), 'train_strength');
    while (s.character.age < 60 && s.character.alive) {
      s = advance(s, EMPTY_CONTENT, { kind: 'months', count: 12 }).state;
      while (s.character.asiPoints > 0 && spendAsi(s, 'strength') !== s) s = spendAsi(s, 'strength');
    }
    expect(s.character.stats.strength).toBe(25);
  });

  it('spreading training grows every score a little (regimens also train a second score)', () => {
    const start = freshLife({ allocation: alloc({ strength: 7, agility: 4, endurance: 2 }) }).character.stats;
    const end = playTo(22, 'spread').character.stats;
    for (const k of STAT_KEYS) {
      expect(end[k] - start[k], k).toBeGreaterThanOrEqual(1);
      expect(end[k] - start[k], k).toBeLessThanOrEqual(8);
    }
  });
});

describe('save migration v5 → v6', () => {
  const v5 = (stats: Stats, age: number): GameState => {
    const { training: _t, xp: _x, asiPoints: _a, ...character } = freshV9().character;
    return { ...freshV9(), version: 5, character: { ...character, stats, age } } as unknown as GameState;
  };

  it('rescales 0–100 scores and credits routine XP for years lived', () => {
    const old = { strength: 5, agility: 30, endurance: 60, intellect: 100, charisma: 0, willpower: 12 };
    const g = migrateGame(v5(old, 22))!;
    expect(g.version).toBe(SAVE_VERSION);
    expect(g.character.stats).toEqual({ strength: 8, agility: 13, endurance: 19, intellect: 20, charisma: 7, willpower: 10 }); // +1 from the default past life (v8)
    expect(g.character.training).toEqual(alloc());
    expect(levelForXp(g.character.xp)).toBe(5);
    expect(g.character.asiPoints).toBe(2);
  });
});

describe('starting cap across every combination', () => {
  it('no first-life or max-prestige build starts any score above 17', async () => {
    const { BIRTHPLACES } = await import('../content/birthplaces');
    const { compatibleRaces } = await import('../content/compatibility');
    const { DEVIL_FRUITS } = await import('../content/devilFruits');
    const { PAST_LIVES } = await import('../content/pastLives');
    const { getRace } = await import('../content/races');
    const { willOfDConflict } = await import('../content/willOfD');
    const { pointsForStats } = await import('../engine/life');
    const meta = { ...INITIAL_META, totalPrestigeEarned: 1000 };
    let checked = 0;
    for (const b of BIRTHPLACES)
      for (const race of compatibleRaces(b.id))
        for (const raceVariant of getRace(race).variants?.map((v) => v.id) ?? [undefined])
          for (const willOfD of [false, true]) {
            if (willOfD && willOfDConflict(race)) continue;
            for (const devilFruit of [null, ...DEVIL_FRUITS.map((f) => f.id)])
              for (const p of PAST_LIVES) {
                const picks = { birthplace: b.id, race, willOfD, devilFruit, pastLife: p.id };
                if (pointsForStats(meta, picks) < 9) continue;
                for (const k of STAT_KEYS) {
                  const s = newLife(lifeInput({ ...picks, raceVariant, allocation: alloc({ [k]: 7 }) }), meta);
                  expect(s.character.stats[k]).toBeLessThanOrEqual(STARTING_MAX);
                  checked++;
                }
              }
          }
    expect(checked).toBeGreaterThan(1000);
  });
});
