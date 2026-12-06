import { produce } from 'immer';
import { describe, expect, it } from 'vitest';
import {
  ACTIONS_PER_YEAR,
  ageUp,
  BASE_STAT,
  BIRTH_YEAR,
  creationPoints,
  doAction,
  emptyStats,
  newLife,
  resolveChoice,
  START_AGE,
  visibleChoices,
} from '../engine/life';
import { INITIAL_META } from '../engine/meta';
import { fullName } from '../engine/names';
import { EMPTY_CONTENT, fixtureContent, freshLife, lifeInput, playLife } from './fixtures';

const outcome = (text: string, effects?: object) => ({ text, effects });

describe('newLife', () => {
  it('starts at the configured age, year and base stats plus allocation', () => {
    // Loguetown gives no strength/agility bonus.
    const s = freshLife({ allocation: { ...emptyStats(), strength: 4 } });
    expect(s.character.age).toBe(START_AGE);
    expect(s.year).toBe(BIRTH_YEAR + START_AGE);
    expect(s.character.stats.strength).toBe(BASE_STAT + 4);
    expect(s.character.stats.agility).toBe(BASE_STAT);
    expect(s.actionsLeft).toBe(ACTIONS_PER_YEAR);
    expect(s.log).toHaveLength(2); // waking up, then your past life
  });

  it('enforces the creation point budget', () => {
    const over = { ...emptyStats(), strength: creationPoints(INITIAL_META) + 1 };
    expect(() => freshLife({ allocation: over })).toThrow();
  });

  it('grants more creation points with prestige', () => {
    expect(creationPoints({ ...INITIAL_META, totalPrestigeEarned: 50 })).toBeGreaterThan(
      creationPoints(INITIAL_META),
    );
  });

  it('requires a first and last name', () => {
    expect(() => newLife(lifeInput({ name: '   ' }), INITIAL_META)).toThrow(/first and last name/);
    expect(() => newLife(lifeInput({ name: 'Luffy' }), INITIAL_META)).toThrow(/first and last name/);
    expect(newLife(lifeInput({ name: ' Monkey   Luffy ' }), INITIAL_META).character.name).toBe('Monkey Luffy');
  });

  it('stores the family name first, as in One Piece', () => {
    expect(fullName('Luffy', 'Monkey')).toBe('Monkey Luffy');
    expect(fullName(' Nico ', ' Ro bin ')).toBe('Robin Nico');
    expect(fullName('Luffy', '')).toBe('Luffy');
  });
});

describe('ageUp', () => {
  it('advances year and age and refills actions', () => {
    let s = freshLife();
    s = doAction(s, 'rest');
    s = ageUp(s, EMPTY_CONTENT);
    expect(s.year).toBe(BIRTH_YEAR + START_AGE + 1);
    expect(s.character.age).toBe(START_AGE + 1);
    expect(s.actionsLeft).toBe(ACTIONS_PER_YEAR);
  });

  it('does not mutate the previous state', () => {
    const s = freshLife();
    const snapshot = structuredClone(s);
    ageUp(s, EMPTY_CONTENT);
    expect(s).toEqual(snapshot);
  });

  it('applies choiceless event effects immediately', () => {
    const content = fixtureContent([
      { id: 'gift', title: 'Gift', text: 'x', weight: 1, priority: true, effects: { berries: 100 } },
    ]);
    const start = freshLife();
    const s = ageUp(start, content);
    expect(s.character.berries - start.character.berries).toBe(100);
    expect(s.pendingEvent).toBeNull();
  });

  it('sets a pending event for events with choices and blocks aging', () => {
    const content = fixtureContent([
      { id: 'pick', title: 'Pick', text: 'x', priority: true, choices: [{ text: 'ok', result: outcome('done') }] },
    ]);
    const s = ageUp(freshLife(), content);
    expect(s.pendingEvent).toEqual({ eventId: 'pick' });
    expect(ageUp(s, content)).toBe(s);
  });

  it('prefers priority events over random ones', () => {
    const content = fixtureContent([
      { id: 'random', title: 'R', text: 'x', weight: 1000, effects: {} },
      { id: 'story', title: 'S', text: 'x', weight: 1, priority: true, effects: {} },
    ]);
    for (let seed = 1; seed <= 20; seed++) {
      const s = ageUp(freshLife({ seed }), content);
      expect(s.eventHistory.story).toBeDefined();
      expect(s.eventHistory.random).toBeUndefined();
    }
  });

  it('respects once and cooldown', () => {
    const content = fixtureContent([
      { id: 'once', title: 'O', text: 'x', priority: true, once: true, effects: { berries: 1 } },
      { id: 'cd', title: 'C', text: 'x', priority: true, cooldown: 3, effects: { berries: 10 } },
    ]);
    let s = freshLife();
    const startBerries = s.character.berries;
    for (let i = 0; i < 12; i++) s = ageUp(s, content);
    const gained = s.character.berries - startBerries;
    // once fires a single time; cd fires at most every 3 years in the other years.
    expect(gained % 10).toBe(1);
    expect(Math.floor(gained / 10)).toBeLessThanOrEqual(4);
  });

  it('only fires events whose conditions pass', () => {
    const content = fixtureContent([
      { id: 'north', title: 'N', text: 'x', priority: true, conditions: { region: ['north_blue'] }, effects: {} },
    ]);
    let s = freshLife({ birthplace: 'loguetown' });
    for (let i = 0; i < 10; i++) s = ageUp(s, content);
    expect(s.eventHistory.north).toBeUndefined();
  });

  it('kills a character whose health hits zero', () => {
    const content = fixtureContent([
      { id: 'hurt', title: 'H', text: 'x', priority: true, effects: { health: -200 } },
    ]);
    const s = ageUp(freshLife(), content);
    expect(s.character.alive).toBe(false);
    expect(s.character.causeOfDeath).toBeTruthy();
    expect(ageUp(s, content)).toBe(s);
  });

  it('eventually kills everyone of old age', () => {
    for (let seed = 1; seed <= 30; seed++) {
      const s = playLife(EMPTY_CONTENT, seed);
      expect(s.character.alive, `seed ${seed}`).toBe(false);
      expect(s.character.causeOfDeath).toBe('Old age');
    }
  });
});

describe('resolveChoice', () => {
  const content = fixtureContent([
    {
      id: 'ev',
      title: 'Ev',
      text: 'x',
      priority: true,
      choices: [
        { text: 'plain', result: outcome('plain', { berries: 5 }) },
        { text: 'hidden', requires: { stats: { intellect: { min: 99 } } }, result: outcome('h') },
        {
          text: 'check',
          check: {
            stat: 'strength',
            dc: -100, // always 95%
            success: outcome('win', { flags: { won: true } }),
            failure: outcome('lose', { flags: { won: false } }),
          },
        },
      ],
    },
  ]);

  it('hides choices whose requirements fail', () => {
    const s = ageUp(freshLife(), content);
    expect(visibleChoices(s, content.eventsById.get('ev')!).map((c) => c.text)).toEqual([
      'plain',
      'check',
    ]);
  });

  it('applies a plain result and clears the pending event', () => {
    const start = freshLife();
    const s = resolveChoice(ageUp(start, content), content, 0);
    expect(s.character.berries - start.character.berries).toBe(5);
    expect(s.pendingEvent).toBeNull();
    expect(s.log.at(-1)!.text).toContain('plain');
  });

  it('resolves stat checks by visible index, mostly succeeding at 95%', () => {
    let wins = 0;
    for (let seed = 1; seed <= 100; seed++) {
      const s = resolveChoice(ageUp(freshLife({ seed }), content), content, 1);
      expect(typeof s.character.flags.won).toBe('boolean');
      if (s.character.flags.won) wins++;
    }
    expect(wins).toBeGreaterThan(80);
  });

  it('ignores out-of-range choices and no-pending calls', () => {
    const s = ageUp(freshLife(), content);
    expect(resolveChoice(s, content, 9)).toBe(s);
    const idle = freshLife();
    expect(resolveChoice(idle, content, 0)).toBe(idle);
  });

  it('drops a pending event whose content was removed', () => {
    const s = ageUp(freshLife(), content);
    expect(resolveChoice(s, EMPTY_CONTENT, 0).pendingEvent).toBeNull();
  });
});

describe('actions', () => {
  it('spends actions and stops at zero', () => {
    let s = freshLife();
    for (let i = 0; i < ACTIONS_PER_YEAR; i++) s = doAction(s, 'train_strength');
    expect(s.actionsLeft).toBe(0);
    expect(s.character.training.strength + s.character.stats.strength).toBeGreaterThan(BASE_STAT);
    expect(doAction(s, 'train_strength')).toBe(s);
  });

  it('rest heals, capped at 100', () => {
    const hurt = produce(freshLife(), (d) => {
      d.character.health = 50;
    });
    expect(doAction(hurt, 'rest').character.health).toBe(65);
    expect(doAction(freshLife(), 'rest').character.health).toBe(100);
  });

  it('work is age-gated and pays berries', () => {
    const young = freshLife();
    expect(doAction(young, 'work')).toBe(young);
    const older = produce(young, (d) => {
      d.character.age = 10;
    });
    expect(doAction(older, 'work').character.berries).toBeGreaterThan(older.character.berries);
  });

  it('is blocked while an event is pending', () => {
    const content = fixtureContent([
      { id: 'p', title: 'P', text: 'x', priority: true, choices: [{ text: 'ok', result: outcome('d') }] },
    ]);
    const s = ageUp(freshLife(), content);
    expect(doAction(s, 'rest')).toBe(s);
  });
});

describe('determinism', () => {
  it('the same seed produces the same life', () => {
    const content = fixtureContent([
      {
        id: 'coin',
        title: 'Coin',
        text: 'x',
        choices: [
          {
            text: 'flip',
            check: { stat: 'agility', dc: 5, success: outcome('h', { berries: 1 }), failure: outcome('t', { health: -30 }) },
          },
        ],
      },
    ]);
    expect(playLife(content, 42)).toEqual(playLife(content, 42));
    expect(playLife(content, 42)).not.toEqual(playLife(content, 43));
  });
});
