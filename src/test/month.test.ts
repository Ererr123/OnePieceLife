/**
 * Phase 1: the monthly clock (docs/design/01-time-and-turns.md and the
 * roadmap in 11-build-plan.md). Months, birthdays, actions, fatigue and
 * morale, upkeep, events per turn, autopilot and the v9 → v10 migration.
 */
import { produce } from 'immer';
import { describe, expect, it } from 'vitest';
import { EXHAUSTED_FATIGUE, getActivity, MONTHLY_HEALING, TIRED_FATIGUE } from '../engine/activities';
import { addMonths, daysInMonth, formatBirthday, formatSpan, monthsBetween, parseDate } from '../engine/clock';
import { checkConditions } from '../engine/conditions';
import {
  advance,
  advanceMonth,
  advanceTurn,
  AUTOPILOT_LIMIT,
  QUIET_AFTER,
  DEFAULT_ACTION,
  lifePhase,
  newLife,
  randomEventChance,
  RANDOM_EVENT_CHANCE,
  resolveChoice,
  SAVE_VERSION,
  setAction,
} from '../engine/life';
import { INITIAL_META } from '../engine/meta';
import { migrateGame, validateSave } from '../engine/save';
import { trainingThreshold, XP_TABLE } from '../engine/stats';
import type { GameState } from '../engine/types';
import { asV9, EMPTY_CONTENT, fixtureContent, freshLife, lifeInput, passYear, playMonth } from './fixtures';
import { parseEventMarkdown } from '../content/markdown';

const outcome = (text: string, effects?: object) => ({ text, effects });
/** A life set up with `fn` (immer recipe). */
const life = (fn: (d: GameState) => void, over = {}) => produce(freshLife(over), fn);

describe('the calendar', () => {
  it('adds, subtracts and formats months across years', () => {
    expect(addMonths({ year: 1509, month: 11 }, 3)).toEqual({ year: 1510, month: 2 });
    expect(addMonths({ year: 1510, month: 1 }, -1)).toEqual({ year: 1509, month: 12 });
    expect(monthsBetween({ year: 1509, month: 3 }, { year: 1510, month: 2 })).toBe(11);
    expect(formatSpan({ year: 1509, month: 3 }, { year: 1509, month: 8 })).toBe('Mar–Aug 1509');
    expect(formatSpan({ year: 1509, month: 11 }, { year: 1510, month: 2 })).toBe('Nov 1509–Feb 1510');
    expect(formatSpan({ year: 1509, month: 3 }, { year: 1509, month: 3 })).toBe('Mar 1509');
    expect(parseDate('1522-02')).toEqual({ year: 1522, month: 2 });
    expect(() => parseDate('1522-13')).toThrow();
  });

  it('a life starts on the sixth birthday, in the chosen or a rolled month', () => {
    const nov = freshLife({ birthMonth: 11 });
    expect(nov.date).toEqual({ year: 1506, month: 11 });
    expect(nov.character.birthMonth).toBe(11);
    const rolled = newLife({ ...lifeInput({ seed: 7 }), birthMonth: undefined }, INITIAL_META);
    expect(rolled.character.birthMonth).toBeGreaterThanOrEqual(1);
    expect(rolled.character.birthMonth).toBeLessThanOrEqual(12);
    expect(rolled.date.month).toBe(rolled.character.birthMonth);
    // Same seed, same month.
    expect(newLife({ ...lifeInput({ seed: 7 }), birthMonth: undefined }, INITIAL_META).character.birthMonth).toBe(
      rolled.character.birthMonth,
    );
    expect(() => freshLife({ birthMonth: 13 })).toThrow(/Birth month/);
  });

  it('a birthday has a day, month and year, chosen or rolled', () => {
    const s = freshLife({ birthMonth: 3, birthDay: 14 });
    expect(s.character).toMatchObject({ birthDay: 14, birthMonth: 3, birthYear: 1500 });
    expect(s.log[0]!.text).toMatch(/^14 March 1506, Loguetown\./);
    expect(formatBirthday(14, 3, 1500)).toBe('14 March 1500');
    expect(() => freshLife({ birthMonth: 2, birthDay: 29 })).toThrow(/Birth day must be 1–28/);
    expect(() => freshLife({ birthDay: 0 })).toThrow(/Birth day/);
    for (let seed = 1; seed <= 50; seed++) {
      const ch = newLife({ ...lifeInput({ seed }), birthMonth: undefined, birthDay: undefined }, INITIAL_META).character;
      expect(ch.birthDay).toBeGreaterThanOrEqual(1);
      expect(ch.birthDay).toBeLessThanOrEqual(daysInMonth(ch.birthMonth));
      // A chosen 31st with a rolled month never overflows it.
      const late = newLife({ ...lifeInput({ seed }), birthMonth: undefined, birthDay: 31 }, INITIAL_META).character;
      expect(late.birthDay).toBe(daysInMonth(late.birthMonth));
    }
  });

  it('the date stops at the month you died in', () => {
    const content = fixtureContent([{ id: 'die', title: 'D', text: 'x', priority: true, effects: { death: 'Shot' } }]);
    const s = advanceMonth(freshLife({ birthMonth: 5 }), content);
    expect(s.character.alive).toBe(false);
    expect(s.date).toEqual({ year: 1506, month: 5 });
  });

  it('you age on your birthday, not on New Year', () => {
    let s = freshLife({ birthMonth: 11 });
    s = advanceMonth(s, EMPTY_CONTENT); // Dec 1506
    expect(s.character.age).toBe(6);
    s = advanceMonth(s, EMPTY_CONTENT); // Jan 1507: a new year, still 6
    expect(s.date).toEqual({ year: 1507, month: 1 });
    expect(s.character.age).toBe(6);
    for (let i = 0; i < 9; i++) s = advanceMonth(s, EMPTY_CONTENT); // Oct 1507
    expect(s.character.age).toBe(6);
    s = advanceMonth(s, EMPTY_CONTENT); // Nov 1507
    expect(s.character.age).toBe(7);
    expect(s.log.some((l) => l.text === 'You turn 7.')).toBe(true);
  });

  it('the yearly checks run on the birthday (Amber Lead counts down by birthdays)', () => {
    let s = life((d) => {
      d.character.flags.amber_lead_syndrome = true;
      d.character.age = 12;
    });
    for (let i = 0; i < 11; i++) s = advanceMonth(s, EMPTY_CONTENT);
    expect(s.character.alive).toBe(true);
    s = advanceMonth(s, EMPTY_CONTENT);
    expect(s.character.alive).toBe(false);
    expect(s.character.causeOfDeath).toBe('Amber Lead Syndrome');
  });

  it('life phases follow age', () => {
    const at = (age: number) => lifePhase({ ...freshLife().character, age, lifespan: 75 });
    expect([at(6), at(11), at(12), at(15), at(16), at(49), at(50)]).toEqual(['childhood', 'childhood', 'youth', 'youth', 'adult', 'adult', 'elder']);
    expect(lifePhase({ ...freshLife().character, age: 50, lifespan: 90 })).toBe('adult'); // long-lived age later
  });
});

describe('actions', () => {
  it('starts on the default action and refuses ones you are too young for', () => {
    const s = freshLife();
    expect(s.action).toBe(DEFAULT_ACTION);
    expect(setAction(s, 'work')).toBe(s); // 10+
    expect(setAction(s, 'train_agility').action).toBe('train_agility');
  });

  it('each action does its thing: training, study, rest, living, work', () => {
    const start = life((d) => {
      d.character.age = 10;
      d.character.health = 50;
    });
    const run = (id: GameState['action']) => advanceMonth(setAction(start, id), EMPTY_CONTENT).character;
    expect(run('train_strength').training.strength).toBeGreaterThan(start.character.training.strength);
    expect(run('study_navigation').subjects.navigation).toBeGreaterThanOrEqual(2);
    expect(run('rest').health).toBeGreaterThan(start.character.health + 16);
    expect(run('live').morale).toBeGreaterThan(start.character.morale);
    expect(run('work').berries).toBeGreaterThanOrEqual(5_000);
    expect(run('odd_jobs').berries).toBeGreaterThanOrEqual(1_000);
  });

  it('too hurt for strenuous actions: nothing runs until you pick something gentler', () => {
    const hurt = life((d) => {
      d.character.health = 20;
      d.action = 'train_strength';
    });
    const r = advance(hurt, EMPTY_CONTENT, { kind: 'turns', count: 1 });
    expect(r.stop).toBe('blocked');
    expect(r.state).toBe(hurt);
    const s = advanceTurn(setAction(hurt, 'study_history'), EMPTY_CONTENT);
    expect(s.character.subjects.history).toBeGreaterThan(0);
    expect(s.log.at(-1)!.text).toMatch(/studied history/i);
  });

  it('a month on one action is one log line', () => {
    const s = advanceMonth(setAction(freshLife(), 'train_strength'), EMPTY_CONTENT);
    expect(s.log.at(-1)!.text).toMatch(/^Jan 1506: trained Strength\./);
    expect(s.log.at(-1)).toMatchObject({ year: 1506, month: 1 });
  });
});

describe('fatigue and morale', () => {
  it('steady drills or study never pile up fatigue; fights and heavy work do, and rest clears them', () => {
    const year = (id: GameState['action'], age = 16) => {
      let s = setAction(life((d) => {
        d.character.age = age;
        d.character.berries = 1e6;
        d.character.xp = 1e6; // max level: no ASI stops
      }), id);
      for (let i = 0; i < 12 && s.character.alive && s.character.bedridden === 0; i++) s = advanceMonth(s, EMPTY_CONTENT);
      return s;
    };
    // What a card shows is the whole change: drills and study cost nothing.
    expect(getActivity('train_strength').fatigue).toBe(0);
    expect(getActivity('study_navigation').fatigue).toBe(0);
    expect(year('train_strength').character.fatigue).toBe(0);
    expect(year('study_navigation').character.fatigue).toBe(0);
    expect(year('work').character.fatigue).toBeGreaterThan(TIRED_FATIGUE / 2);
    const fighter = advance(setAction(life((d) => {
      d.character.age = 16;
      d.character.xp = 1e6;
    }), 'street_fights'), EMPTY_CONTENT, { kind: 'months', count: 2 }).state;
    expect(fighter.character.fatigue).toBeGreaterThan(0);
    const rested = advanceTurn(setAction(fighter, 'rest'), EMPTY_CONTENT);
    expect(rested.character.fatigue).toBeLessThan(fighter.character.fatigue);
  });

  it('fatigue moves by exactly what the card says, every turn, with no jump when the month turns', () => {
    let drill = setAction(freshLife(), 'train_strength');
    let fight = setAction(life((d) => {
      d.character.age = 16;
      d.character.xp = 1e6;
      d.character.health = 100;
    }), 'street_fights');
    const fights: number[] = [];
    for (let i = 0; i < 4; i++) {
      drill = advanceTurn(drill, EMPTY_CONTENT);
      expect(drill.character.fatigue).toBe(0);
      fight = advanceTurn(produce(fight, (d) => void (d.character.health = 100)), EMPTY_CONTENT);
      fights.push(fight.character.fatigue);
    }
    const step = getActivity('street_fights').fatigue;
    expect(fights).toEqual([step, 2 * step, 3 * step, 4 * step]);
  });

  it('past 70 fatigue training gives half progress, and from 85 a quarter', () => {
    const progress = (fatigue: number) => {
      let total = 0;
      for (let seed = 1; seed <= 40; seed++) {
        const s = produce(freshLife({ seed }), (d) => {
          d.character.fatigue = fatigue;
          d.action = 'train_strength';
        });
        total += advanceTurn(s, EMPTY_CONTENT).character.training.strength;
      }
      return total;
    };
    const fresh = progress(0);
    const tired = progress(TIRED_FATIGUE + 1);
    const exhausted = progress(EXHAUSTED_FATIGUE);
    expect(tired).toBeLessThan(fresh * 0.7);
    expect(exhausted).toBeGreaterThan(0);
    expect(exhausted).toBeLessThan(tired);
  });

  it('at 100 you collapse: the next month (two turns) is spent in bed and autopilot stops', () => {
    // One street fight from 100 minus its cost.
    const s = life((d) => {
      d.character.age = 16;
      d.character.xp = 1e6;
      d.character.fatigue = 100 - getActivity('street_fights').fatigue;
      d.action = 'street_fights';
    });
    const r = advance(s, EMPTY_CONTENT, { kind: 'months', count: 6 });
    expect(['collapsed', 'injured']).toContain(r.stop);
    expect(r.state.log.some((l) => /collapse from exhaustion/.test(l.text))).toBe(true);
    expect(r.turns).toBe(1);
    expect(r.state.character.bedridden).toBe(2);
    // Both turns in bed are rest: no fights.
    const bed = advance(r.state, EMPTY_CONTENT, { kind: 'turns', count: 2 }).state;
    expect(bed.character.fights).toEqual(r.state.character.fights);
    expect(bed.character.bedridden).toBe(0);
    expect(bed.character.training).toEqual(r.state.character.training);
    expect(bed.log.some((l) => /in bed/.test(l.text))).toBe(true);
  });

  it('living lifts morale; grinding wears it down toward a floor, not zero', () => {
    let grind = freshLife();
    for (let i = 0; i < 24; i++) grind = playMonth(grind, EMPTY_CONTENT, 'train_strength', 'train_willpower');
    expect(grind.character.morale).toBeLessThan(60);
    expect(grind.character.morale).toBeGreaterThan(20);
  });
});

describe("the month's end", () => {
  it('heals a little and lets morale drift back toward 50; nothing costs money', () => {
    const s = life((d) => {
      d.character.age = 20;
      d.character.health = 50;
      d.character.morale = 90;
      d.character.berries = 1_000;
      d.action = 'study_navigation';
    });
    const after = advanceMonth(s, EMPTY_CONTENT).character;
    expect(after.health).toBe(50 + MONTHLY_HEALING);
    expect(after.morale).toBeLessThan(90);
    expect(after.berries).toBe(1_000);
  });
});

describe('events by the month', () => {
  const story = (id: string, extra = {}) => ({ id, title: id, text: 'x', priority: true, effects: {}, ...extra });

  it('at most one a turn (two a month); the next story event waits for the next turn', () => {
    const content = fixtureContent([story('a', { once: true }), story('b', { once: true }), story('c', { once: true })]);
    const one = advanceTurn(freshLife(), content);
    expect(Object.keys(one.eventHistory)).toHaveLength(1);
    const two = advanceTurn(one, content);
    expect(Object.keys(two.eventHistory)).toHaveLength(2);
    expect(two.date).toEqual(addMonths(freshLife().date, 1));
    expect(Object.keys(advanceTurn(two, content).eventHistory)).toHaveLength(3);
  });

  it('an event that needs an answer holds time; the next one comes the turn after', () => {
    const content = fixtureContent([
      story('ask', { once: true, weight: 1000, effects: undefined, choices: [{ text: 'ok', result: outcome('fine') }] }),
      story('then', { once: true, weight: 1, effects: { berries: 7 } }),
    ]);
    // Seeds where "ask" is drawn first.
    for (let seed = 1; seed <= 10; seed++) {
      const s = advanceTurn(freshLife({ seed }), content);
      if (s.pendingEvent?.eventId !== 'ask') continue;
      expect(s.eventHistory.then).toBeUndefined();
      expect(advanceTurn(s, content)).toBe(s);
      const next = advanceTurn(resolveChoice(s, content, 0), content);
      expect(next.eventHistory.then).toBeDefined();
      return;
    }
    throw new Error('no seed drew "ask" first');
  });

  it('random events are rarer in childhood and after busy turns', () => {
    const adult = life((d) => void (d.character.age = 20));
    expect(randomEventChance(adult)).toBe(RANDOM_EVENT_CHANCE);
    expect(randomEventChance(freshLife())).toBe(RANDOM_EVENT_CHANCE / 2);
    expect(randomEventChance({ ...adult, eventStreak: QUIET_AFTER })).toBe(RANDOM_EVENT_CHANCE / 2);
  });

  it('a random event fires in roughly a third of adult months', () => {
    const content = fixtureContent([{ id: 'r', title: 'R', text: 'x', effects: {} }]);
    let hits = 0;
    for (let seed = 1; seed <= 400; seed++) {
      const s = advanceMonth(life((d) => void (d.character.age = 20), { seed }), content);
      if (s.eventHistory.r) hits++;
    }
    expect(hits / 400).toBeGreaterThan(0.25);
    expect(hits / 400).toBeLessThan(0.45);
  });

  it('date and month conditions', () => {
    const s = freshLife({ birthMonth: 3 }); // Mar 1506
    expect(checkConditions(s, { date: { min: '1506-03', max: '1506-03' } })).toBe(true);
    expect(checkConditions(s, { date: { min: '1506-04' } })).toBe(false);
    expect(checkConditions(s, { date: { max: '1506-02' } })).toBe(false);
    expect(checkConditions(s, { month: [12, 1, 2] })).toBe(false);
    expect(checkConditions(s, { month: [3] })).toBe(true);
    expect(() => fixtureContent([story('bad', { conditions: { date: { min: '1506-3' } } })])).toThrow();
  });

  it('Markdown events take date shorthands', () => {
    const md = (when: string) => parseEventMarkdown(`---\nid: d\ntitle: D\nwhen: ${when}\n---\nText.\n`).events[0]!.raw.conditions;
    expect(md('{ date: 1522-02 to 1523-10 }')).toEqual({ date: { min: '1522-02', max: '1523-10' } });
    expect(md('{ date: 1522-02+ }')).toEqual({ date: { min: '1522-02' } });
    expect(md('{ date: "<=1523-10" }')).toEqual({ date: { max: '1523-10' } });
    expect(md('{ date: 1522-02, month: 12 }')).toEqual({ date: { min: '1522-02', max: '1522-02' }, month: [12] });
  });
});

describe('autopilot', () => {
  it('runs the asked number of months into one summary line', () => {
    const s = setAction(freshLife(), 'live'); // too little XP to level up
    const r = advance(s, EMPTY_CONTENT, { kind: 'months', count: 5 });
    expect(r).toMatchObject({ months: 5, stop: 'done' });
    expect(r.state.date).toEqual({ year: 1506, month: 6 });
    expect(r.state.log.length).toBe(s.log.length + 1);
    expect(r.state.log.at(-1)!.text).toBe('Jan–May 1506: lived a little.');
  });

  it('a birthday or event splits the summary, so the log reads in order', () => {
    const s = produce(setAction(freshLife({ birthMonth: 1 }), 'live'), (d) => {
      d.character.xp = 1e9; // max level: no level-up lines
    });
    const r = advance(s, EMPTY_CONTENT, { kind: 'months', count: 18 });
    expect(r.state.log.slice(s.log.length).map((l) => l.text)).toEqual([
      'Jan–Dec 1506: lived a little.',
      'You turn 7.',
      'Jan–Jun 1507: lived a little.',
    ]);
  });

  it('until a date, and until the next birthday', () => {
    const s = freshLife({ birthMonth: 5 });
    expect(advance(s, EMPTY_CONTENT, { kind: 'date', date: { year: 1507, month: 2 } }).state.date).toEqual({ year: 1507, month: 2 });
    const b = advance(s, EMPTY_CONTENT, { kind: 'birthday' });
    expect(b).toMatchObject({ months: 12, stop: 'done' });
    expect(b.state.character.age).toBe(7);
  });

  it('stops for any event', () => {
    const content = fixtureContent([{ id: 'r', title: 'R', text: 'x', effects: {} }]);
    const adult = life((d) => {
      d.character.age = 20;
      d.character.berries = 1e6;
    });
    const r = advance(adult, content, { kind: 'event' });
    expect(r.stop).toBe('event');
    expect(r.state.eventHistory.r).toBeDefined();
  });

  it('stops for an Ability Score Improvement', () => {
    const s = life((d) => {
      d.character.xp = XP_TABLE[3]! - 1; // one XP short of level 4
    });
    const r = advance(s, EMPTY_CONTENT, { kind: 'months', count: 12 });
    expect(r).toMatchObject({ turns: 1, months: 0, stop: 'asi' });
  });

  it('stops when something new opens up (odd jobs at 8)', () => {
    const s = life((d) => void (d.character.age = 7));
    const r = advance(s, EMPTY_CONTENT, { kind: 'event' });
    expect(r.stop).toBe('unlocked');
    expect(r.state.character.age).toBe(8);
  });

  it('stops at death', () => {
    const s = life((d) => {
      d.character.flags.amber_lead_syndrome = true;
      d.character.age = 12;
      d.character.berries = 1e6;
    });
    const r = advance(s, EMPTY_CONTENT, { kind: 'months', count: 24 });
    expect(r).toMatchObject({ months: 12, stop: 'dead' });
  });

  it('gives up after ten quiet years', () => {
    const s = life((d) => {
      d.character.age = 20;
      d.character.xp = 1e9; // max level: no more ASIs
      d.character.berries = 1e9;
      d.action = 'live';
    });
    expect(advance(s, EMPTY_CONTENT, { kind: 'event' })).toMatchObject({ turns: AUTOPILOT_LIMIT, months: 120, stop: 'limit' });
  });

  it('does nothing while an event waits or after death', () => {
    const waiting = life((d) => void (d.pendingEvent = { eventId: 'x' }));
    expect(advance(waiting, EMPTY_CONTENT, { kind: 'event' }).state).toBe(waiting);
    const dead = life((d) => void (d.character.alive = false));
    expect(advance(dead, EMPTY_CONTENT, { kind: 'months', count: 3 }).state).toBe(dead);
  });
});

describe('save migration v9 → v10 → v11', () => {
  const played = () => {
    const content = fixtureContent([{ id: 'r', title: 'R', text: 'x', priority: true, once: true, effects: {} }]);
    return produce(passYear(advanceMonth(freshLife(), content), content), (d) => {
      d.character.training.strength = 5;
    });
  };

  it('turns the year into a date in a rolled birth month, and fills in the new fields', () => {
    const v9 = asV9(played());
    const old = v9 as unknown as { year: number; eventHistory: Record<string, number> };
    const g = migrateGame(v9)!;
    expect(g.version).toBe(SAVE_VERSION);
    expect(g.date.year).toBe(old.year);
    expect(g.date.month).toBe(g.character.birthMonth);
    expect(g.character.birthMonth).toBeGreaterThanOrEqual(1);
    expect(g.character.birthMonth).toBeLessThanOrEqual(12);
    expect(g.character.birthDay).toBeGreaterThanOrEqual(1);
    expect(g.character.birthDay).toBeLessThanOrEqual(daysInMonth(g.character.birthMonth));
    expect(g.eventHistory.r).toEqual({ year: old.eventHistory.r, month: 1 });
    expect(g.action).toBe('train_strength'); // v10's routine began with strength drills
    expect(g.eventQueue).toEqual([]);
    expect(g.character).toMatchObject({ fatigue: 0, morale: 60, bedridden: 0 });
    expect('lifestyle' in g.character).toBe(false);
    expect(Object.values(g.character.subjects).every((v) => v === 0)).toBe(true);
    expect('actionsLeft' in g).toBe(false);
    expect('year' in g).toBe(false);
    expect(() => validateSave(g, INITIAL_META)).not.toThrow();
    // The same save always migrates to the same month.
    expect(migrateGame(asV9(played()))!.date).toEqual(g.date);
  });

  it('scales training progress to the new thresholds, so no progress is lost', () => {
    const g = migrateGame(asV9(played()))!;
    // Strength 10: 5 of 10 in v9 is half the new cost.
    expect(g.character.training.strength).toBe(trainingThreshold(10) / 2);
  });

  it('v10 saves (months, no birth day) get a day that fits their month', () => {
    const { birthDay: _d, ...character } = freshLife({ birthMonth: 2 }).character;
    const v10 = { ...freshLife({ birthMonth: 2 }), version: 10, character } as unknown as GameState;
    const g = migrateGame(v10)!;
    expect(g.version).toBe(SAVE_VERSION);
    expect(g.character.birthDay).toBeGreaterThanOrEqual(1);
    expect(g.character.birthDay).toBeLessThanOrEqual(28);
    expect(() => validateSave(g, INITIAL_META)).not.toThrow();
  });

  it('a migrated life plays on', () => {
    // Drilling every turn for a year would exhaust a child: live a little instead.
    const g = setAction(migrateGame(asV9(played()))!, 'live');
    const r = advance(g, EMPTY_CONTENT, { kind: 'months', count: 12 });
    expect(r.state.character.age).toBe(g.character.age + 1);
  });
});
