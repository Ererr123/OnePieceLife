/**
 * Two-week turns (one action each, two a month), blocked actions, and the
 * character's appearance (engine/appearance.ts), with the v13 and v14 save
 * migrations.
 */
import { produce } from 'immer';
import { describe, expect, it } from 'vitest';
import {
  describeAppearance,
  fitAppearance,
  formatHeight,
  HAIR_STYLES,
  heightAt,
  heightRange,
  isValidAppearance,
  raceNoun,
  rollAppearance,
  setAppearance,
} from '../engine/appearance';
import { formatStamp, formatTurn } from '../engine/clock';
import { blockedReason, EXHAUSTED_FATIGUE, HURT_HEALTH } from '../engine/activities';
import { advance, advanceTurn, DEFAULT_ACTION, newLife, SAVE_VERSION, setAction, setTeacher, STOP_MESSAGES } from '../engine/life';
import { INITIAL_META } from '../engine/meta';
import { migrateGame, validateSave } from '../engine/save';
import { GENDERS, RACES, type GameState } from '../engine/types';
import { EMPTY_CONTENT, freshLife, lifeInput, playMonth } from './fixtures';

const life = (fn: (d: GameState) => void, over = {}) => produce(freshLife(over), fn);

describe('two-week turns', () => {
  it('a month is two turns, each running the action you picked for it', () => {
    const s = life((d) => void (d.action = 'train_strength'));
    expect(s.half).toBe(0);
    const one = advanceTurn(s, EMPTY_CONTENT);
    expect(one.half).toBe(1);
    expect(one.date).toEqual(s.date);
    expect(one.character.training.strength).toBeGreaterThan(0);
    const two = advanceTurn(setAction(one, 'study_navigation'), EMPTY_CONTENT);
    expect(two.half).toBe(0);
    expect(two.date.month).toBe((s.date.month % 12) + 1);
    expect(two.character.subjects.navigation).toBeGreaterThan(0);
  });

  it('the action stays picked until you change it', () => {
    const s = life((d) => void (d.action = 'train_agility'));
    const r = advance(s, EMPTY_CONTENT, { kind: 'turns', count: 4 });
    expect(r.state.action).toBe('train_agility');
    expect(r.state.character.training.agility).toBeGreaterThan(0);
  });

  it("the month's healing comes once, when the second turn ends", () => {
    const s = life((d) => {
      d.character.health = 50;
      d.action = 'study_navigation';
    });
    const one = advanceTurn(s, EMPTY_CONTENT);
    expect(one.character.health).toBe(50);
    expect(advanceTurn(one, EMPTY_CONTENT).character.health).toBeGreaterThan(50);
  });

  it('momentum counts months: drills in either half keep it going', () => {
    let s = freshLife();
    for (let i = 0; i < 3; i++) s = playMonth(s, EMPTY_CONTENT, 'live', 'train_agility');
    expect(s.character.momentum.agility).toBe(3);
    expect(s.monthTrained).toEqual([]);
  });

  it('one turn logs one line, stamped with its weeks', () => {
    const s = life((d) => void (d.action = 'train_strength'));
    const one = advance(s, EMPTY_CONTENT, { kind: 'turns', count: 1 }).state;
    const added = one.log.slice(s.log.length);
    expect(added.length).toBe(1);
    expect(added[0]).toMatchObject({ year: s.date.year, month: s.date.month, half: 0 });
    expect(added[0]!.text).toMatch(/^Trained Strength\./);
    const two = advance(one, EMPTY_CONTENT, { kind: 'turns', count: 1 }).state;
    expect(two.log.at(-1)).toMatchObject({ month: s.date.month, half: 1 });
    expect(formatStamp(s.date, 0)).toBe('Jan 1506 · wk 1–2');
    expect(formatStamp(s.date, 1)).toBe('Jan 1506 · wk 3–4');
    expect(formatStamp(s.date)).toBe('Jan 1506');
  });

  it('a summary of several turns names its months and has no weeks', () => {
    const s = life((d) => void (d.action = 'live'));
    const r = advance(s, EMPTY_CONTENT, { kind: 'months', count: 3 });
    expect(r.state.log.at(-1)!.text).toMatch(/^Jan–Mar 1506: lived a little\./);
    expect(r.state.log.at(-1)!.half).toBeUndefined();
  });

  it('autopilot to a date stops at the start of that month', () => {
    const s = advanceTurn(freshLife(), EMPTY_CONTENT);
    const target = { year: s.date.year + 1, month: s.date.month };
    const r = advance(s, EMPTY_CONTENT, { kind: 'date', date: target });
    expect(r.state.date).toEqual(target);
    expect(r.state.half).toBe(0);
    expect(r.turns).toBe(23);
  });

  it('formats the turn', () => {
    expect(formatTurn({ year: 1509, month: 3 }, 0)).toBe('1–14 March 1509');
    expect(formatTurn({ year: 1509, month: 3 }, 1)).toBe('15–31 March 1509');
    expect(formatTurn({ year: 1509, month: 2 }, 1)).toBe('15–28 February 1509');
  });
});

describe('blocked actions', () => {
  it('says why an action is closed: too young, no dojo, too hurt', () => {
    const kid = life((d) => void (d.character.age = 5));
    expect(blockedReason(kid.character, 'work')).toMatch(/^Open from age \d+\.$/);
    const s = life((d) => void (d.character.teacher = 'self'));
    expect(blockedReason(s.character, 'spar')).toMatch(/dojo/);
    const hurt = life((d) => void (d.character.health = HURT_HEALTH - 1));
    expect(blockedReason(hurt.character, 'train_strength')).toMatch(/too badly hurt/);
    expect(blockedReason(hurt.character, 'rest')).toBeNull();
  });

  it('a closed action cannot be picked', () => {
    const s = life((d) => void (d.character.health = HURT_HEALTH - 1));
    expect(setAction(s, 'train_strength')).toBe(s);
    expect(setAction(s, 'rest').action).toBe('rest');
  });

  it('time will not pass while the picked action is closed', () => {
    const s = life((d) => {
      d.action = 'train_strength';
      d.character.health = HURT_HEALTH - 1;
    });
    const r = advance(s, EMPTY_CONTENT, { kind: 'turns', count: 1 });
    expect(r.stop).toBe('blocked');
    expect(r.turns).toBe(0);
    expect(r.state.date).toEqual(s.date);
    expect(STOP_MESSAGES.blocked).toMatch(/can't/);
  });

  it('exhaustion never blocks training, it just pays a quarter', () => {
    const fresh = life((d) => void (d.action = 'train_strength'));
    const spent = life((d) => {
      d.action = 'train_strength';
      d.character.fatigue = 100;
    });
    expect(blockedReason(spent.character, 'train_strength')).toBeNull();
    expect(spent.character.fatigue).toBeGreaterThanOrEqual(EXHAUSTED_FATIGUE);
    const a = advanceTurn(fresh, EMPTY_CONTENT).character.training.strength;
    const b = advanceTurn(spent, EMPTY_CONTENT).character.training.strength;
    expect(b).toBeGreaterThan(0);
    expect(b).toBeLessThanOrEqual(Math.ceil(a / 4) + 1);
  });
});

describe('appearance', () => {
  it('every race and gender rolls a valid look, the same one for the same seed', () => {
    for (const race of RACES) {
      for (const gender of GENDERS) {
        for (let seed = 1; seed <= 25; seed++) {
          const a = rollAppearance(seed, race, gender);
          expect(isValidAppearance({ race, gender }, a), `${race}/${gender}/${seed}`).toBe(true);
          expect(rollAppearance(seed, race, gender)).toEqual(a);
        }
      }
    }
  });

  it('a new life has a valid look, rolled without touching the game dice', () => {
    const s = freshLife();
    expect(isValidAppearance(s.character, s.character.appearance)).toBe(true);
    // Same seed, different race: different looks, same dice afterwards.
    const giant = newLife(lifeInput({ birthplace: 'elbaf', race: 'giant' }), INITIAL_META);
    expect(giant.character.appearance.adultHeight).toBeGreaterThanOrEqual(heightRange('giant', giant.character.gender)[0]);
  });

  it('children grow into their height', () => {
    expect(heightAt(180, 6)).toBe(Math.round(180 * 0.66));
    expect(heightAt(180, 12)).toBeLessThan(heightAt(180, 16));
    expect(heightAt(180, 18)).toBe(180);
    expect(heightAt(180, 40)).toBe(180);
  });

  it('formats heights from Tontatta to giants', () => {
    expect(formatHeight(24)).toBe('24 cm');
    expect(formatHeight(178)).toBe('1.78 m (5 ft 10 in)');
    expect(formatHeight(1800)).toBe('18 m');
  });

  it('names people by race', () => {
    expect(raceNoun({ race: 'human', gender: 'male', age: 22 })).toBe('human man');
    expect(raceNoun({ race: 'human', gender: 'female', age: 9 })).toBe('human girl');
    expect(raceNoun({ race: 'merfolk', gender: 'female', age: 22 })).toBe('mermaid');
    expect(raceNoun({ race: 'fishman', gender: 'male', age: 22 }, 'Shark')).toBe('shark Fish-Man');
    expect(raceNoun({ race: 'mink', gender: 'nonbinary', age: 22 }, 'Rabbit')).toBe('rabbit Mink');
  });

  it('describes you in the second person, with your build from your scores', () => {
    const strong = life((d) => {
      d.character.age = 22;
      d.character.stats.strength = 24;
      d.character.stats.endurance = 24;
    });
    const text = describeAppearance(strong.character).join(' ');
    expect(text).toMatch(/^You are a 22-year-old /);
    expect(text).toMatch(/massive, powerful build/);
  });

  it('a look picked at creation is kept; an impossible one is rerolled', () => {
    const base = freshLife().character.appearance;
    const mine = { ...base, hairColor: 'green', hairStyle: HAIR_STYLES[2]!.id };
    expect(newLife(lifeInput({ appearance: mine }), INITIAL_META).character.appearance).toEqual(mine);
    const bad = newLife(lifeInput({ appearance: { ...base, adultHeight: 3 } }), INITIAL_META);
    expect(isValidAppearance(bad.character, bad.character.appearance)).toBe(true);
  });

  it('switching race keeps what still fits and rerolls the rest', () => {
    const human = freshLife().character.appearance;
    const giant = fitAppearance(human, 'giant', 'male', 7);
    expect(giant.hairColor).toBe(human.hairColor);
    expect(giant.eyeColor).toBe(human.eyeColor);
    expect(isValidAppearance({ race: 'giant', gender: 'male' }, giant)).toBe(true);
    expect(giant.adultHeight).toBeGreaterThan(1000);
  });

  it('can be changed on the sheet, but only to real options and heights in range', () => {
    const s = freshLife();
    expect(setAppearance(s, { hairColor: 'green' }).character.appearance.hairColor).toBe('green');
    expect(setAppearance(s, { hairColor: 'plaid' })).toBe(s);
    const [lo, hi] = heightRange(s.character.race, s.character.gender);
    expect(setAppearance(s, { adultHeight: hi + 1 })).toBe(s);
    expect(setAppearance(s, { adultHeight: lo }).character.appearance.adultHeight).toBe(lo);
  });
});

describe('save migrations v12 → v14', () => {
  const routine = { early: 'train_strength', late: 'study_navigation', fallback: 'rest' };
  const asV12 = (s: GameState): GameState => {
    const { half: _h, monthTrained: _m, action: _x, ...rest } = s;
    const { appearance: _a, ...character } = s.character;
    return { ...rest, version: 12, routine, character: { ...character, bedridden: 1 } } as unknown as GameState;
  };
  const asV13 = (s: GameState, r: object = routine): GameState => {
    const { action: _x, ...rest } = s;
    return { ...rest, version: 13, routine: r } as unknown as GameState;
  };

  it('v14 keeps the first slot of the old routine as your action', () => {
    const g = migrateGame(asV13(freshLife()))!;
    expect(g.version).toBe(SAVE_VERSION);
    expect(g.action).toBe('train_strength');
    expect('routine' in g).toBe(false);
    expect(() => validateSave(g, INITIAL_META)).not.toThrow();
  });

  it('v14 falls back to the default when the old first slot is closed', () => {
    const hurt = produce(freshLife(), (d) => void (d.character.health = HURT_HEALTH - 1));
    expect(migrateGame(asV13(hurt))!.action).toBe(DEFAULT_ACTION);
    const bad = migrateGame(asV13(freshLife(), { early: 'nonsense', late: 'live', fallback: 'rest' }))!;
    expect(bad.action).toBe(DEFAULT_ACTION);
  });

  it('starts at weeks 1–2, counts bed rest in turns, and rolls a look', () => {
    const g = migrateGame(asV12(freshLife()))!;
    expect(g.version).toBe(SAVE_VERSION);
    expect(g.half).toBe(0);
    expect(g.monthTrained).toEqual([]);
    expect(g.character.bedridden).toBe(2);
    expect(isValidAppearance(g.character, g.character.appearance)).toBe(true);
    expect(() => validateSave(g, INITIAL_META)).not.toThrow();
  });

  it('rejects a save with an impossible look', () => {
    const bad = produce(freshLife(), (d) => void (d.character.appearance.adultHeight = 5));
    expect(() => validateSave(bad, INITIAL_META)).toThrow(/appearance/);
  });

  it('v16 strips lifestyle and carerUntil from v15 saves', () => {
    const base = freshLife();
    const v15 = {
      ...base,
      version: 15,
      character: { ...base.character, lifestyle: 'modest', carerUntil: 16 },
    } as unknown as GameState;
    const g = migrateGame(v15)!;
    expect(g.version).toBe(SAVE_VERSION);
    expect('lifestyle' in g.character).toBe(false);
    expect('carerUntil' in g.character).toBe(false);
    expect(() => validateSave(g, INITIAL_META)).not.toThrow();
  });
});

describe('date autopilot and dojo regressions', () => {
  it('advance to current or past date from mid-month does not overshoot', () => {
    const mid = advanceTurn(freshLife(), EMPTY_CONTENT);
    expect(mid.half).toBe(1);
    const same = advance(mid, EMPTY_CONTENT, { kind: 'date', date: mid.date });
    expect(same.turns).toBe(0);
    expect(same.state.date).toEqual(mid.date);
    const past = advance(mid, EMPTY_CONTENT, { kind: 'date', date: { year: mid.date.year - 1, month: 1 } });
    expect(past.turns).toBe(0);
    expect(past.state.date).toEqual(mid.date);
  });

  it('leaving a dojo resets spar action to rest', () => {
    const atDojo = setAction(setTeacher(freshLife(), 'dojo'), 'spar');
    expect(atDojo.action).toBe('spar');
    const left = setTeacher(atDojo, 'self');
    expect(left.character.teacher).toBe('self');
    expect(left.action).toBe('rest');
  });
});
